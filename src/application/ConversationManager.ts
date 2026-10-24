import type { ChatCard, ChatMessage, Intent } from '@/src/domain/types';
import { SAFE_PHRASES } from '@/src/domain/safetyRules';
import { chatRepo, notesRepo } from '@/src/infrastructure/db/repositories';
import { getActiveProvider } from '@/src/infrastructure/ai/providerFactory';
import { MockAIProvider } from '@/src/infrastructure/ai/MockAIProvider';
import type { ChatTurn } from '@/src/infrastructure/ai/AIProvider';
import { classifyIntent, extractNoteBody } from './IntentRouter';
import { buildPatientContext, type PatientContext } from './PatientContextService';
import { detectEmergency, replyFlagsEmergency, sanitizeReply } from './SafetyLayer';
import { checkInteractions, formatReport, type InteractionReport } from './InteractionChecker';

export type SendOptions = {
  /** Called with the partial assistant text while the provider streams. */
  onPartial?: (text: string) => void;
  signal?: AbortSignal;
};

export type SendResult = { user: ChatMessage; assistant: ChatMessage };

const HISTORY_TURNS = 6;

function cardForIntent(intent: Intent, ctx: PatientContext): ChatCard | null {
  switch (intent) {
    case 'QUERY_MEDICATIONS':
      return ctx.medications.length ? { type: 'medications', items: ctx.medications } : null;
    case 'QUERY_ALLERGIES':
      return ctx.allergies.length ? { type: 'allergies', items: ctx.allergies } : null;
    case 'QUERY_CONDITIONS':
      return ctx.conditions.length ? { type: 'conditions', items: ctx.conditions } : null;
    case 'QUERY_LAB_RESULTS':
      return ctx.labs.length ? { type: 'lab_results', items: ctx.labs.slice(0, 8) } : null;
    default:
      return null;
  }
}

async function recentHistory(): Promise<ChatTurn[]> {
  const messages = await chatRepo.list(HISTORY_TURNS * 2);
  return messages
    .filter(m => m.role !== 'system' && m.intent !== 'EMERGENCY_DETECTION')
    .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));
}

/**
 * One conversational turn: persist → safety pre-check → intent → context → provider → safety post-check → persist.
 * Emergencies never reach the model: the card is shown immediately.
 */
export async function sendMessage(text: string, options: SendOptions = {}): Promise<SendResult> {
  const trimmed = text.trim();
  const user = await chatRepo.insert({ role: 'user', content: trimmed, intent: null, card: null });

  const emergency = detectEmergency(trimmed);
  if (emergency.isEmergency) {
    const intro = emergency.ruleId === 'self_harm' ? SAFE_PHRASES.selfHarmIntro : SAFE_PHRASES.emergencyIntro;
    const assistant = await chatRepo.insert({
      role: 'assistant',
      content: intro,
      intent: 'EMERGENCY_DETECTION',
      card: { type: 'emergency', reason: emergency.reason ?? 'Posible emergencia' },
    });
    return { user, assistant };
  }

  const { intent } = classifyIntent(trimmed);

  if (intent === 'SAVE_NOTE') {
    const body = extractNoteBody(trimmed);
    if (body) {
      const note = await notesRepo.insert(body);
      const assistant = await chatRepo.insert({
        role: 'assistant',
        content: 'Nota guardada en tu expediente.',
        intent,
        card: { type: 'note_saved', noteId: note.id },
      });
      return { user, assistant };
    }
  }

  const context = await buildPatientContext();
  const history = (await recentHistory()).slice(0, -1); // exclude the message we just stored
  const provider = await getActiveProvider();

  // Offline reference check whenever the message names a medicine (or asks about one).
  let report: InteractionReport | null = null;
  const probe = checkInteractions(trimmed, context.medications, context.allergies);
  if (intent === 'CHECK_CONTRAINDICATION' || probe.mentioned.length) report = probe;
  const warningsText = report ? formatReport(report) : undefined;

  let partial = '';
  const onToken = (token: string) => {
    partial += token;
    options.onPartial?.(partial);
  };
  const chatInput = { intent, message: trimmed, history, context, warningsText };
  let raw: string;
  let fallbackNote = '';
  try {
    raw = await provider.chat(chatInput, onToken, options.signal);
  } catch (err: any) {
    if (provider.id === 'mock' || options.signal?.aborted) throw err;
    // The on-device model failed (memory, template, abort): answer with the rule-based provider instead.
    console.warn('[MedVault] local provider failed, falling back to rules', err);
    partial = '';
    raw = await new MockAIProvider().chat(chatInput, onToken);
    fallbackNote = '\n\n(El modelo local no pudo responder esta vez; esta respuesta usa solo tu expediente.)';
  }

  const modelFlaggedEmergency = replyFlagsEmergency(raw);
  const { text: sanitized } = sanitizeReply(raw, { appendDisclaimer: provider.id !== 'mock' && !fallbackNote });
  const safeText = `${sanitized}${fallbackNote}`;
  const card: ChatCard | null = modelFlaggedEmergency
    ? { type: 'emergency', reason: 'El asistente detectó síntomas que requieren atención' }
    : report && report.warnings.length
      ? { type: 'warnings', items: report.warnings }
      : cardForIntent(intent, context);

  const assistant = await chatRepo.insert({
    role: 'assistant',
    content: safeText,
    intent: modelFlaggedEmergency ? 'EMERGENCY_DETECTION' : intent,
    card,
  });
  return { user, assistant };
}

export const WELCOME_MESSAGE =
  'Hola. Puedo organizar y explicar la información que guardes en tu expediente. No diagnostico ni cambio tratamientos.';
