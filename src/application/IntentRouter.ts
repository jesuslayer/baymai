import type { Intent } from '@/src/domain/types';
import { normalize } from '@/src/domain/safetyRules';

type Rule = { intent: Intent; pattern: RegExp };

// Order matters: the first matching rule wins. Emergency detection is handled by SafetyLayer before this runs.
// Spanish and English patterns side by side.
const RULES: Rule[] = [
  { intent: 'SAVE_NOTE', pattern: /^(nota|anota|apunta|guarda (una |esta )?nota|recuerda que|recordar que|registra que)\b|\bguard(a|ame) (esto|esta nota)\b|^(note|remember that|remind me that|save (a |this )?note|write down|jot down)\b/ },
  { intent: 'ANALYZE_DOCUMENT', pattern: /\b(analiza|revisa|lee|procesa|extrae)\b.*\b(documento|receta|foto|imagen|pdf|archivo|resultado|informe|estudio)\b|\badjunt(o|ar|e)\b|\b(analy[sz]e|review|read|scan|process|extract)\b.*\b(document|prescription|photo|picture|image|pdf|file|result|report)\b|\battach(ed|ment)?\b/ },
  { intent: 'CHECK_CONTRAINDICATION', pattern: /\bpuedo (tomar|tomarme|usar|beber)\b|\binteracci|\bcontraindic|\bjunto con\b|\bmezclar\b|\bcompatible|\bal mismo tiempo que\b|\bcombinar\b|\befectos? (secundarios?|adversos?)\b|\bque no debo\b|\bes (malo|peligroso|seguro)\b|\bme hace dano\b|\breaccion(es)? (adversa|secundaria)|\bprecaucion|\bcan i (take|use|drink|have)\b|\bis it (safe|ok|okay|bad|dangerous)\b|\b(together|along) with\b|\bmix(ing)?\b|\bcombin(e|ing)\b|\bat the same time as\b|\bside effects?\b|\badverse (effects?|reactions?)\b|\bwhat (should|shouldn'?t) i (not )?take\b|\bharmful\b|\bprecautions?\b/ },
  { intent: 'QUERY_SUMMARY', pattern: /\bresum(e|en|ir)\b|\bexpediente\b|\btodo lo que (tengo|sabes|hay)\b|\bmi (informacion|historial|historia clinica)\b|\bque (tengo|hay) (registrado|guardado)\b|\bmis datos\b|\bsummar(y|ize|ise)\b|\boverview\b|\bmy (records?|history|medical history|information|data)\b|\beverything (you have|on record|i have)\b|\bwhat (do you have|is) on record\b/ },
  { intent: 'QUERY_MEDICATIONS', pattern: /\bmedic(amento|ina|acion)|\bpastilla|\bremedio|\bfarmaco|\bdosis\b|\btratamiento\b|\bque (tomo|estoy tomando)\b|\bmis (pastillas|medicinas)\b|\bcuando (tomo|me toca)\b|\bmedic(ation|ine)s?\b|\bmeds\b|\bpills?\b|\btablets?\b|\bdrugs?\b|\bdos(e|age)\b|\btreatment\b|\bwhat (am i|do i) tak(e|ing)\b|\bwhen (do i|should i) take\b/ },
  { intent: 'QUERY_ALLERGIES', pattern: /\balergi|\balergic|\ballerg/ },
  { intent: 'QUERY_LAB_RESULTS', pattern: /\blaboratorio|\banalisis\b|\bexamen(es)?\b|\bresultado(s)?\b|\bglucosa|\bcolesterol|\bhemoglobina|\btriglicerid|\bcreatinina|\bprueba(s)? de sangre\b|\bvalores?\b|\blab(s| results?| work| tests?)\b|\bblood (test|work)s?\b|\btest results?\b|\bglucose\b|\bcholesterol\b|\bhemoglobin\b|\btriglycerid|\bcreatinine\b|\b(my )?(levels?|values?)\b/ },
  { intent: 'QUERY_CONDITIONS', pattern: /\bcondicion|\benfermedad|\bdiagnos|\bpadezco|\bpadecimiento|\bhipertension|\bdiabetes|\basma\b|\bcronic|\bconditions?\b|\bdiseases?\b|\bdiagnos(is|ed)\b|\bhypertension\b|\basthma\b|\bchronic\b|\bwhat('?s| is) wrong with me\b/ },
];

export type RoutedIntent = { intent: Intent; matchedBy: 'attachment' | 'rule' | 'default' };

export function classifyIntent(text: string, options: { hasAttachment?: boolean } = {}): RoutedIntent {
  if (options.hasAttachment) return { intent: 'ANALYZE_DOCUMENT', matchedBy: 'attachment' };
  const n = normalize(text);
  for (const rule of RULES) {
    if (rule.pattern.test(n)) return { intent: rule.intent, matchedBy: 'rule' };
  }
  return { intent: 'GENERAL_HEALTH_QUESTION', matchedBy: 'default' };
}

/** Strips the "nota:" / "anota que" prefix so only the note body is stored. */
export function extractNoteBody(text: string): string {
  return text
    .replace(/^\s*(nota|anota|apunta|guarda (una |esta )?nota|recuerda que|recordar que|registra que|note|remember that|remind me that|save (a |this )?note|write down|jot down)\s*[:\-–]?\s*/i, '')
    .trim();
}
