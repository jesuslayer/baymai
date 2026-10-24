import { extractJsonObject, isEmptyAnalysis, normalizeAnalysisResult } from '../analysisSchema';

describe('extractJsonObject', () => {
  it('parses plain JSON and fenced JSON', () => {
    expect(extractJsonObject('{"a":1}')).toEqual({ a: 1 });
    expect(extractJsonObject('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJsonObject('Aquí tienes: {"a":1} fin')).toEqual({ a: 1 });
  });
  it('returns null for garbage', () => {
    expect(extractJsonObject('no json here')).toBeNull();
  });
});

describe('normalizeAnalysisResult', () => {
  it('coerces a sloppy model answer into a valid result', () => {
    const r = normalizeAnalysisResult({
      document_type: 'RECETA',
      confidence: 87,
      medications: [
        { name: 'Amoxicilina', dose: 500, frequency: 'cada 8 h', confidence: '0.9' },
        { name: '', dose: '1' },
        'not an object',
      ],
      allergies: [{ substance: 'Penicilina' }],
      lab_results: [{ test: 'Glucosa', value: 92, unit: 'mg/dL', reference_range: null, confidence: 120 }],
      warnings: ['ok', 3, null],
    });
    expect(r).not.toBeNull();
    expect(r!.document_type).toBe('OTHER');
    expect(r!.confidence).toBeCloseTo(0.87);
    expect(r!.medications).toHaveLength(1);
    expect(r!.medications[0]).toMatchObject({ name: 'Amoxicilina', dose: '500', confidence: 0.9, duration: null, route: null });
    expect(r!.allergies[0]).toMatchObject({ substance: 'Penicilina', reaction: null, confidence: 0.5 });
    expect(r!.lab_results[0].confidence).toBe(1);
    expect(r!.warnings).toEqual(['ok', '3']);
    expect(r!.conditions).toEqual([]);
    expect(isEmptyAnalysis(r!)).toBe(false);
  });

  it('drops items whose name is a literal placeholder like "null"', () => {
    const r = normalizeAnalysisResult({
      document_type: 'PRESCRIPTION',
      medications: [{ name: 'Amoxicilina', dose: 'null', frequency: 'N/A' }],
      allergies: [{ substance: 'null' }, { substance: 'ninguna' }],
      conditions: [{ name: '-' }],
    });
    expect(r!.medications).toHaveLength(1);
    expect(r!.medications[0].dose).toBeNull();
    expect(r!.medications[0].frequency).toBeNull();
    expect(r!.allergies).toEqual([]);
    expect(r!.conditions).toEqual([]);
  });

  it('returns null when the payload is not an object', () => {
    expect(normalizeAnalysisResult('texto')).toBeNull();
    expect(normalizeAnalysisResult([1, 2])).toBeNull();
  });
});
