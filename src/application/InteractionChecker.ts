import type { Allergy, Medication } from '@/src/domain/types';
import {
  ALLERGY_RULES, DRUGS, INTERACTION_RULES, PRECAUTION_RULES, normalizeDrugText,
  type DrugClass, type DrugEntry, type Severity,
} from '@/src/domain/drugKnowledge';

export type DrugMention = { entry: DrugEntry; matched: string };

export type Warning = {
  id: string;
  kind: 'interaction' | 'allergy' | 'precaution';
  severity: Severity;
  /** Names involved, e.g. ["Ibuprofeno", "Losartán"]. */
  drugs: string[];
  risk: string;
  advice: string;
  source: string;
};

export type InteractionReport = {
  mentioned: DrugMention[];
  known: DrugMention[];
  warnings: Warning[];
  /** Drugs the user named that the reference does not know. */
  unknownTerms: string[];
};

const SEVERITY_ORDER: Record<Severity, number> = { alta: 0, media: 1, baja: 2 };

/** Finds known drugs in free text. Longer synonyms win so "amoxicilina clavulanico" beats "amoxicilina". */
export function findDrugMentions(text: string): DrugMention[] {
  const n = ` ${normalizeDrugText(text).replace(/[^a-z0-9ñ ]+/g, ' ')} `;
  const found = new Map<string, DrugMention>();
  for (const entry of DRUGS) {
    for (const syn of [...entry.synonyms].sort((a, b) => b.length - a.length)) {
      if (n.includes(` ${syn} `) || (syn.length > 5 && n.includes(` ${syn}`))) {
        if (!found.has(entry.name)) found.set(entry.name, { entry, matched: syn });
        break;
      }
    }
  }
  return [...found.values()];
}

function pairWarnings(a: DrugMention, b: DrugMention): Warning[] {
  const out: Warning[] = [];
  for (const rule of INTERACTION_RULES) {
    const direct = a.entry.classes.includes(rule.a) && b.entry.classes.includes(rule.b);
    const reverse = a.entry.classes.includes(rule.b) && b.entry.classes.includes(rule.a);
    if (!direct && !reverse) continue;
    if (rule.a === rule.b && a.entry.name === b.entry.name) continue; // same drug twice is not an interaction
    out.push({
      id: `${rule.id}:${a.entry.name}:${b.entry.name}`,
      kind: 'interaction',
      severity: rule.severity,
      drugs: [a.entry.name, b.entry.name],
      risk: rule.risk,
      advice: rule.advice,
      source: rule.source,
    });
  }
  return out;
}

function allergyWarnings(mention: DrugMention, allergies: Allergy[]): Warning[] {
  const out: Warning[] = [];
  for (const allergy of allergies) {
    const text = normalizeDrugText(`${allergy.substance} ${allergy.reaction ?? ''}`);
    for (const rule of ALLERGY_RULES) {
      if (!rule.allergyPattern.test(text)) continue;
      if (!rule.classes.some(c => mention.entry.classes.includes(c))) continue;
      out.push({
        id: `${rule.id}:${mention.entry.name}:${allergy.id}`,
        kind: 'allergy',
        severity: 'alta',
        drugs: [mention.entry.name, `alergia: ${allergy.substance}`],
        risk: rule.risk,
        advice: rule.advice,
        source: rule.source,
      });
    }
  }
  return out;
}

function precautionWarnings(mentions: DrugMention[]): Warning[] {
  const out: Warning[] = [];
  const classes = new Set<DrugClass>(mentions.flatMap(m => m.entry.classes));
  for (const rule of PRECAUTION_RULES) {
    if (!rule.classes.some(c => classes.has(c))) continue;
    const names = mentions.filter(m => m.entry.classes.some(c => rule.classes.includes(c))).map(m => m.entry.name);
    out.push({ id: rule.id, kind: 'precaution', severity: 'baja', drugs: names, risk: rule.text, advice: '', source: rule.source });
  }
  return out;
}

function dedupe(warnings: Warning[]): Warning[] {
  const seen = new Set<string>();
  return warnings
    .filter(w => {
      const key = `${w.kind}:${w.risk}:${[...w.drugs].sort().join('|')}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((x, y) => SEVERITY_ORDER[x.severity] - SEVERITY_ORDER[y.severity]);
}

/** Crude guess of drug-like words the reference does not know, so the UI can say "no lo conozco" honestly. */
function unknownDrugTerms(text: string, mentions: DrugMention[]): string[] {
  const n = normalizeDrugText(text);
  const candidates = n.match(/\b[a-z]{6,}(?:ina|ino|ol|olol|pril|sartan|mab|ato|ida|ona|cina|zol|fen|mida|tina|xina)\b/g) ?? [];
  const known = new Set(mentions.flatMap(m => m.entry.synonyms));
  const stop = new Set(['medicina', 'medicinas', 'pastilla', 'pastillas', 'consulta', 'cocina', 'oficina', 'semana', 'persona', 'mañana']);
  return [...new Set(candidates.filter(c => !known.has(c) && !stop.has(c) && !DRUGS.some(d => d.synonyms.includes(c))))];
}

/**
 * Checks a free-text question against the user's confirmed medications and allergies.
 * `question` may name one or several drugs ("¿puedo tomar ibuprofeno?"); every mentioned drug is
 * checked against the others mentioned and against each medication in the vault.
 */
export function checkInteractions(question: string, medications: Medication[], allergies: Allergy[]): InteractionReport {
  const mentioned = findDrugMentions(question);
  const known = medications
    .filter(m => m.active)
    .flatMap(m => findDrugMentions(m.name).slice(0, 1));
  const warnings: Warning[] = [];

  for (let i = 0; i < mentioned.length; i++) {
    for (let j = i + 1; j < mentioned.length; j++) warnings.push(...pairWarnings(mentioned[i], mentioned[j]));
    for (const k of known) if (k.entry.name !== mentioned[i].entry.name) warnings.push(...pairWarnings(mentioned[i], k));
    warnings.push(...allergyWarnings(mentioned[i], allergies));
  }
  warnings.push(...precautionWarnings(mentioned));

  return { mentioned, known, warnings: dedupe(warnings), unknownTerms: unknownDrugTerms(question, mentioned) };
}

/** Same check between the medicines already in the vault (used after saving a new one). */
export function checkVaultInteractions(medications: Medication[], allergies: Allergy[]): Warning[] {
  const known = medications.filter(m => m.active).flatMap(m => findDrugMentions(m.name).slice(0, 1));
  const warnings: Warning[] = [];
  for (let i = 0; i < known.length; i++) {
    for (let j = i + 1; j < known.length; j++) warnings.push(...pairWarnings(known[i], known[j]));
    warnings.push(...allergyWarnings(known[i], allergies));
  }
  return dedupe(warnings);
}

const SEVERITY_LABEL: Record<Severity, string> = { alta: 'Riesgo alto', media: 'Precaución', baja: 'Ten en cuenta' };

/** Plain-Spanish rendering used by the rule-based provider and as context for the local model. */
export function formatReport(report: InteractionReport): string {
  const lines: string[] = [];
  const interactions = report.warnings.filter(w => w.kind !== 'precaution');
  const precautions = report.warnings.filter(w => w.kind === 'precaution');
  if (!report.mentioned.length) {
    return 'No reconocí ningún medicamento en tu pregunta. Escribe el nombre tal como aparece en la caja.';
  }
  if (interactions.length) {
    lines.push('Esto es lo que está documentado para lo que mencionas y lo que tienes registrado:');
    for (const w of interactions) {
      lines.push(`• ${SEVERITY_LABEL[w.severity]} · ${w.drugs.join(' + ')}: ${w.risk} ${w.advice}`.trim());
    }
  } else {
    lines.push(
      `No tengo documentada ninguna interacción entre ${report.mentioned.map(m => m.entry.name).join(', ')} y tus medicamentos registrados en mi lista de referencia. Eso no significa que la combinación sea segura: mi lista es limitada.`,
    );
  }
  for (const p of precautions) lines.push(`• ${p.risk}`);
  if (report.unknownTerms.length) lines.push(`No conozco: ${report.unknownTerms.join(', ')}. Pregunta a tu farmacéutico.`);
  lines.push('Confirma siempre con tu médico o farmacéutico antes de tomar algo nuevo.');
  return lines.join('\n');
}
