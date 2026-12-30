import type { Allergy, Medication } from '@/src/domain/types';
import {
  ALLERGY_RULES, DRUGS, INTERACTION_RULES, PRECAUTION_RULES, normalizeDrugText,
  type DrugClass, type DrugEntry, type Severity,
} from '@/src/domain/drugKnowledge';
import { ALLERGIES_EN, INTERACTIONS_EN, PRECAUTIONS_EN, SOURCES_EN } from '@/src/domain/drugKnowledge.en';
import { getLocale, t } from '@/src/i18n';

/** Picks the rule text in the active language (English falls back to Spanish if a translation is missing). */
function localized(kind: 'interaction' | 'allergy', id: string, es: { risk: string; advice: string }) {
  if (getLocale() !== 'en') return es;
  const table = kind === 'interaction' ? INTERACTIONS_EN : ALLERGIES_EN;
  return table[id] ?? es;
}
function localizedPrecaution(id: string, es: string): string {
  return getLocale() === 'en' ? PRECAUTIONS_EN[id] ?? es : es;
}
function localizedSource(source: string): string {
  return getLocale() === 'en' ? SOURCES_EN[source] ?? source : source;
}

/** `label` is the name the person used: several medicines share one entry, so showing the entry name would confuse. */
export type DrugMention = { entry: DrugEntry; matched: string; label: string };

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
  /** Active medicines in the vault that the reference does not know, so nothing was compared with them. */
  notCompared: string[];
};

const SEVERITY_ORDER: Record<Severity, number> = { alta: 0, media: 1, baja: 2 };

/** "Losartan potassium" is a salt, not a potassium supplement; the same goes for calcium and magnesium salts. */
const SALTS: RegExp[] = [
  /\b(losartan|diclofenaco?|penicil+ina?(?: [vg])?|clavulan\w+)( de)? (potassium|potasico|potasica|potasio)\b/g,
  /\b(atorvastatina?|rosuvastatina?)( de)? (calcium|calcica|calcio)\b/g,
  /\b((?:es)?omeprazole?)( de)? (magnesium|magnesico|magnesio)\b/g,
];
const clean = (s: string) => normalizeDrugText(s).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/ +/g, ' ').trim();
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Finds known drugs in free text. Longer synonyms win so "amoxicilina clavulanico" beats "amoxicilina". */
export function findDrugMentions(text: string): DrugMention[] {
  const n = ` ${SALTS.reduce((acc, salt) => acc.replace(salt, '$1'), clean(text))} `;
  const found = new Map<string, DrugMention>();
  for (const entry of DRUGS) {
    for (const syn of entry.synonyms.map(clean).sort((a, b) => b.length - a.length)) {
      if (n.includes(` ${syn} `) || (syn.length > 5 && n.includes(` ${syn}`))) {
        if (!found.has(entry.name)) {
          found.set(entry.name, { entry, matched: syn, label: clean(entry.name) === syn ? entry.name : capitalize(syn) });
        }
        break;
      }
    }
  }
  return [...found.values()];
}

const NOT_MEDICINES = new Set(['Alcohol', 'Toronja / pomelo']);

function pairWarnings(a: DrugMention, b: DrugMention): Warning[] {
  const out: Warning[] = [];
  if (a.entry.name === b.entry.name) {
    if (NOT_MEDICINES.has(a.entry.name)) return out;
    return [{
      id: `same_group:${a.label}:${b.label}`,
      kind: 'interaction',
      severity: 'media',
      drugs: [a.label, b.label],
      risk: t('interactions.sameGroupRisk'),
      advice: t('interactions.sameGroupAdvice'),
      source: t('interactions.recordSource'),
    }];
  }
  for (const rule of INTERACTION_RULES) {
    const direct = a.entry.classes.includes(rule.a) && b.entry.classes.includes(rule.b);
    const reverse = a.entry.classes.includes(rule.b) && b.entry.classes.includes(rule.a);
    if (!direct && !reverse) continue;
    const text = localized('interaction', rule.id, rule);
    out.push({
      id: `${rule.id}:${a.entry.name}:${b.entry.name}`,
      kind: 'interaction',
      severity: rule.severity,
      drugs: [a.label, b.label],
      risk: text.risk,
      advice: text.advice,
      source: localizedSource(rule.source),
    });
  }
  return out;
}

function directAllergy(label: string, allergy: Allergy): Warning {
  return {
    id: `direct_allergy:${label}:${allergy.id}`,
    kind: 'allergy',
    severity: 'alta',
    drugs: [label, t('interactions.allergyLabel', { substance: allergy.substance })],
    risk: t('interactions.directAllergyRisk'),
    advice: t('interactions.directAllergyAdvice'),
    source: t('interactions.recordSource'),
  };
}

/** Allergies to medicines outside the reference list still count when the text names them literally. */
function literalAllergyWarnings(text: string, allergies: Allergy[]): Warning[] {
  const n = ` ${clean(text)} `;
  return allergies
    .filter(a => {
      const substance = clean(a.substance);
      return substance.length >= 4 && !findDrugMentions(a.substance).length && n.includes(` ${substance} `);
    })
    .map(a => directAllergy(a.substance, a));
}

function allergyWarnings(mention: DrugMention, allergies: Allergy[]): Warning[] {
  const out: Warning[] = [];
  for (const allergy of allergies) {
    const text = normalizeDrugText(allergy.substance);
    const before = out.length;
    for (const rule of ALLERGY_RULES) {
      if (!rule.allergyPattern.test(text)) continue;
      if (!rule.classes.some(c => mention.entry.classes.includes(c))) continue;
      const localizedText = localized('allergy', rule.id, rule);
      out.push({
        id: `${rule.id}:${mention.entry.name}:${allergy.id}`,
        kind: 'allergy',
        severity: 'alta',
        drugs: [mention.label, t('interactions.allergyLabel', { substance: allergy.substance })],
        risk: localizedText.risk,
        advice: localizedText.advice,
        source: localizedSource(rule.source),
      });
    }
    // No family rule, but it is the very medicine (or group) the person is allergic to.
    if (out.length === before && findDrugMentions(allergy.substance).some(m => m.entry.name === mention.entry.name)) {
      out.push(directAllergy(mention.label, allergy));
    }
  }
  return out;
}

function precautionWarnings(mentions: DrugMention[]): Warning[] {
  const out: Warning[] = [];
  const classes = new Set<DrugClass>(mentions.flatMap(m => m.entry.classes));
  for (const rule of PRECAUTION_RULES) {
    if (!rule.classes.some(c => classes.has(c))) continue;
    const names = mentions.filter(m => m.entry.classes.some(c => rule.classes.includes(c))).map(m => m.label);
    out.push({
      id: rule.id, kind: 'precaution', severity: 'baja', drugs: names,
      risk: localizedPrecaution(rule.id, rule.text), advice: '', source: localizedSource(rule.source),
    });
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
  const active = medications.filter(m => m.active).map(m => ({ name: m.name, drugs: findDrugMentions(m.name) }));
  const known = active.flatMap(m => m.drugs);
  const warnings: Warning[] = [];

  for (let i = 0; i < mentioned.length; i++) {
    for (let j = i + 1; j < mentioned.length; j++) warnings.push(...pairWarnings(mentioned[i], mentioned[j]));
    for (const k of known) warnings.push(...pairWarnings(mentioned[i], k));
    warnings.push(...allergyWarnings(mentioned[i], allergies));
  }
  warnings.push(...literalAllergyWarnings(question, allergies));
  warnings.push(...precautionWarnings(mentioned));

  return {
    mentioned, known, warnings: dedupe(warnings), unknownTerms: unknownDrugTerms(question, mentioned),
    notCompared: active.filter(m => !m.drugs.length).map(m => m.name),
  };
}

/** Same check between the medicines already in the vault (used after saving a new one). */
export function checkVaultInteractions(medications: Medication[], allergies: Allergy[]): Warning[] {
  const active = medications.filter(m => m.active);
  const known = active.map(m => findDrugMentions(m.name));
  const warnings: Warning[] = [];
  for (let i = 0; i < known.length; i++) {
    // Components of one combined pill are not checked against each other: they were formulated together.
    for (let j = i + 1; j < known.length; j++) {
      for (const a of known[i]) for (const b of known[j]) warnings.push(...pairWarnings(a, b));
    }
    for (const a of known[i]) warnings.push(...allergyWarnings(a, allergies));
    warnings.push(...literalAllergyWarnings(active[i].name, allergies));
  }
  return dedupe(warnings);
}

/** Plain-language rendering (active locale) used by the rule-based provider and as context for the local model. */
export function formatReport(report: InteractionReport): string {
  const lines: string[] = [];
  const interactions = report.warnings.filter(w => w.kind !== 'precaution');
  const precautions = report.warnings.filter(w => w.kind === 'precaution');
  if (!report.mentioned.length && !interactions.length) return t('interactions.notRecognized');
  if (interactions.length) {
    lines.push(t('interactions.intro'));
    for (const w of interactions) {
      const severity = t(`interactions.severity.${w.severity}` as const);
      lines.push(`• ${severity} · ${w.drugs.join(' + ')}: ${w.risk} ${w.advice}`.trim());
    }
  } else {
    lines.push(t('interactions.nothingDocumented', { drugs: report.mentioned.map(m => m.label).join(', ') }));
  }
  for (const p of precautions) lines.push(`• ${p.risk}`);
  if (report.unknownTerms.length) lines.push(t('interactions.unknown', { terms: report.unknownTerms.join(', ') }));
  if (report.notCompared.length) lines.push(t('interactions.notCompared', { names: report.notCompared.join(', ') }));
  lines.push(t('interactions.confirm'));
  return lines.join('\n');
}
