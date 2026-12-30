import type { AnalysisJob, AnalysisResult, MedicalDocument } from '@/src/domain/types';
import { isEmptyAnalysis } from '@/src/domain/analysisSchema';
import {
  allergiesRepo, analysisRepo, chatRepo, conditionsRepo, documentsRepo, labResultsRepo, medicationsRepo,
} from '@/src/infrastructure/db/repositories';
import { getActiveProvider } from '@/src/infrastructure/ai/providerFactory';
import { deleteCachedFile, storePickedDocument, type PickedAsset } from '@/src/infrastructure/files/documentStore';
import { isPdfRasterizationSupported, rasterizePdf } from '@/src/infrastructure/files/PdfRasterizer';
import { checkVaultInteractions } from './InteractionChecker';
import { t } from '@/src/i18n';

export type AttachResult = { document: MedicalDocument; job: AnalysisJob };

/** Stores the attachment, opens a DRAFT job and announces it in the chat. */
export async function attachDocument(asset: PickedAsset): Promise<AttachResult> {
  const document = await storePickedDocument(asset);
  const job = await analysisRepo.create(document.id, 'DRAFT');
  await chatRepo.insert({
    role: 'user',
    content: t('assistant.attachedMessage', { name: document.name }),
    intent: 'ANALYZE_DOCUMENT',
    card: { type: 'analysis', jobId: job.id, documentName: document.name, status: job.status },
  });
  return { document, job };
}

export type AnalysisOutcome = { job: AnalysisJob; document: MedicalDocument };

/**
 * Runs the analysis after the user consented. State machine:
 * DRAFT → WAITING_CONSENT → PROCESSING_LOCAL → NEEDS_REVIEW | FAILED.
 */
export async function runAnalysis(jobId: string, signal?: AbortSignal): Promise<AnalysisOutcome> {
  const job = await analysisRepo.get(jobId);
  if (!job) throw new Error(t('review.analysisErrors.jobNotFound'));
  const document = await documentsRepo.get(job.documentId);
  if (!document) throw new Error(t('review.analysisErrors.docNotFound'));

  const provider = await getActiveProvider();
  await analysisRepo.update(jobId, { status: 'PROCESSING_LOCAL', providerUsed: provider.id, error: null });
  const started = Date.now();
  let pages: string[] = [];
  try {
    // The rule-based provider cannot read documents. Never show made-up data as if it had been read.
    if (provider.id === 'mock') throw new Error(t('review.analysisErrors.needsModel'));
    let imageUris: string[] = [];
    if (document.kind === 'image') imageUris = [document.uri];
    else if (document.kind === 'pdf') {
      if (!isPdfRasterizationSupported()) {
        throw new Error(t('review.analysisErrors.pdfUnsupported'));
      }
      pages = (await rasterizePdf(document.uri)).map(p => p.uri);
      imageUris = pages;
      if (!imageUris.length) throw new Error(t('review.analysisErrors.pdfFailed'));
    } else {
      throw new Error(t('review.analysisErrors.onlyImages'));
    }

    const result = await provider.analyzeDocument({ imageUris }, signal);
    const durationMs = Date.now() - started;
    if (result.document_type === 'UNREADABLE' || (isEmptyAnalysis(result) && !result.raw_text)) {
      await analysisRepo.update(jobId, {
        status: 'FAILED', result, durationMs,
        error: t('review.analysisErrors.unreadable'),
      });
    } else {
      await analysisRepo.update(jobId, { status: 'NEEDS_REVIEW', result, durationMs, error: null });
    }
  } catch (err: any) {
    await analysisRepo.update(jobId, {
      status: 'FAILED', durationMs: Date.now() - started,
      error: String(err?.message ?? err ?? t('review.analysisErrors.unknown')),
    });
  } finally {
    pages.forEach(deleteCachedFile);
  }
  const updated = (await analysisRepo.get(jobId))!;
  return { job: updated, document };
}

/** What the user kept after reviewing; items are already edited copies of the extracted ones. */
export type ReviewSelection = {
  medications: AnalysisResult['medications'];
  allergies: AnalysisResult['allergies'];
  conditions: AnalysisResult['conditions'];
  labResults: AnalysisResult['lab_results'];
  labDate: string | null;
};

/** Writes the confirmed items into the vault and closes the job as SAVED. */
export async function saveReview(jobId: string, selection: ReviewSelection): Promise<number> {
  const job = await analysisRepo.get(jobId);
  if (!job) throw new Error(t('review.analysisErrors.jobNotFound'));
  const base = { source: 'ai' as const, confirmed: true, documentId: job.documentId };
  let count = 0;
  for (const m of selection.medications) {
    await medicationsRepo.insert({ ...base, name: m.name, dose: m.dose, frequency: m.frequency, duration: m.duration, route: m.route, active: true });
    count++;
  }
  for (const a of selection.allergies) {
    await allergiesRepo.insert({ ...base, substance: a.substance, reaction: a.reaction, severity: null });
    count++;
  }
  for (const c of selection.conditions) {
    await conditionsRepo.insert({ ...base, name: c.name, status: c.status, diagnosedAt: null });
    count++;
  }
  for (const l of selection.labResults) {
    await labResultsRepo.insert({ ...base, test: l.test, value: l.value, unit: l.unit, referenceRange: l.reference_range, takenAt: selection.labDate });
    count++;
  }
  await analysisRepo.update(jobId, { status: 'SAVED' });
  const document = await documentsRepo.get(job.documentId);
  await chatRepo.insert({
    role: 'assistant',
    content: count
      ? t('assistant.savedRecords', { count, name: document?.name ?? t('cards.document') })
      : t('assistant.savedNothing', { name: document?.name ?? t('cards.document') }),
    intent: 'ANALYZE_DOCUMENT',
    card: document ? { type: 'analysis', jobId, documentName: document.name, status: 'SAVED' } : null,
  });
  // Cross-check the whole vault now that it changed; warn about documented interactions.
  if (selection.medications.length) {
    const [meds, allergies] = await Promise.all([medicationsRepo.list(true), allergiesRepo.list()]);
    const warnings = checkVaultInteractions(meds, allergies);
    if (warnings.length) {
      await chatRepo.insert({
        role: 'assistant',
        content: t('assistant.vaultWarnings'),
        intent: 'CHECK_CONTRAINDICATION',
        card: { type: 'warnings', items: warnings },
      });
    }
  }
  return count;
}

export async function discardAnalysis(jobId: string): Promise<void> {
  await analysisRepo.update(jobId, { status: 'DISCARDED' });
}
