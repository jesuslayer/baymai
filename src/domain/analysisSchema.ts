import type {
  AnalysisResult, DocumentType, ExtractedAllergy, ExtractedCondition, ExtractedLabResult, ExtractedMedication,
} from './types';

const DOCUMENT_TYPES: DocumentType[] = [
  'PRESCRIPTION', 'LAB_RESULT', 'MEDICAL_REPORT', 'DISCHARGE_SUMMARY', 'VACCINATION', 'OTHER', 'UNREADABLE',
];

const confidence = { type: 'number', minimum: 0, maximum: 1 };
const nullableString = { type: ['string', 'null'] };

/** JSON Schema given to the model as `response_format` (spec §15.3). Kept shallow for small models. */
export const ANALYSIS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'document_type', 'confidence', 'raw_text', 'patient', 'doctor', 'institution', 'date',
    'medications', 'allergies', 'conditions', 'lab_results', 'warnings',
  ],
  properties: {
    document_type: { type: 'string', enum: DOCUMENT_TYPES },
    confidence,
    raw_text: { type: 'string' },
    patient: nullableString,
    doctor: nullableString,
    institution: nullableString,
    date: { ...nullableString, description: 'ISO 8601 YYYY-MM-DD si se puede inferir' },
    medications: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'dose', 'frequency', 'duration', 'route', 'confidence'],
        properties: {
          name: { type: 'string' }, dose: nullableString, frequency: nullableString,
          duration: nullableString, route: nullableString, confidence,
        },
      },
    },
    allergies: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['substance', 'reaction', 'confidence'],
        properties: { substance: { type: 'string' }, reaction: nullableString, confidence },
      },
    },
    conditions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'status', 'confidence'],
        properties: { name: { type: 'string' }, status: nullableString, confidence },
      },
    },
    lab_results: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['test', 'value', 'unit', 'reference_range', 'confidence'],
        properties: {
          test: { type: 'string' }, value: nullableString, unit: nullableString, reference_range: nullableString, confidence,
        },
      },
    },
    warnings: { type: 'array', items: { type: 'string' } },
  },
} as const;

// ---------- lenient normalizer: the model output is untrusted ----------

/** Literal placeholders small models write when a value is absent (the grammar forces a string). */
const NULL_WORDS = new Set(['null', 'none', 'n/a', 'na', 'nan', 'undefined', 'ninguno', 'ninguna', 'ninguno/a', 'no aplica', 'no especificado', 'not specified', 'unknown', 'desconocido', '-', '—', '–', '...']);

const str = (v: unknown): string | null => {
  if (typeof v === 'string') {
    const t = v.trim();
    if (!t.length || NULL_WORDS.has(t.toLowerCase())) return null;
    return t;
  }
  if (typeof v === 'number') return String(v);
  return null;
};
const num01 = (v: unknown, fallback = 0.5): number => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(1, Math.max(0, n > 1 && n <= 100 ? n / 100 : n));
};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null);

export function extractJsonObject(text: string): unknown | null {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start === -1 || end <= start) return null;
    try {
      return JSON.parse(trimmed.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

/** Coerces whatever the model returned into an AnalysisResult. Returns null only if it is not an object at all. */
export function normalizeAnalysisResult(input: unknown): AnalysisResult | null {
  const o = obj(input);
  if (!o) return null;
  const documentType = DOCUMENT_TYPES.includes(o.document_type as DocumentType) ? (o.document_type as DocumentType) : 'OTHER';

  const medications: ExtractedMedication[] = arr(o.medications)
    .map(obj)
    .filter((m): m is Record<string, unknown> => !!m && !!str(m.name))
    .map(m => ({
      name: str(m.name)!, dose: str(m.dose), frequency: str(m.frequency), duration: str(m.duration),
      route: str(m.route), confidence: num01(m.confidence),
    }));
  const allergies: ExtractedAllergy[] = arr(o.allergies)
    .map(obj)
    .filter((a): a is Record<string, unknown> => !!a && !!str(a.substance))
    .map(a => ({ substance: str(a.substance)!, reaction: str(a.reaction), confidence: num01(a.confidence) }));
  const conditions: ExtractedCondition[] = arr(o.conditions)
    .map(obj)
    .filter((c): c is Record<string, unknown> => !!c && !!str(c.name))
    .map(c => ({ name: str(c.name)!, status: str(c.status), confidence: num01(c.confidence) }));
  const labResults: ExtractedLabResult[] = arr(o.lab_results)
    .map(obj)
    .filter((l): l is Record<string, unknown> => !!l && !!str(l.test))
    .map(l => ({
      test: str(l.test)!, value: str(l.value), unit: str(l.unit), reference_range: str(l.reference_range),
      confidence: num01(l.confidence),
    }));

  return {
    document_type: documentType,
    confidence: num01(o.confidence),
    raw_text: str(o.raw_text) ?? '',
    patient: str(o.patient),
    doctor: str(o.doctor),
    institution: str(o.institution),
    date: str(o.date),
    medications,
    allergies,
    conditions,
    lab_results: labResults,
    warnings: arr(o.warnings).map(str).filter((w): w is string => !!w),
  };
}

export function isEmptyAnalysis(r: AnalysisResult): boolean {
  return !r.medications.length && !r.allergies.length && !r.conditions.length && !r.lab_results.length;
}
