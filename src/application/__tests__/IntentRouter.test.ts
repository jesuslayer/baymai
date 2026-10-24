import { classifyIntent, extractNoteBody } from '../IntentRouter';

describe('classifyIntent', () => {
  const cases: [string, string][] = [
    ['¿Qué medicamentos tomo?', 'QUERY_MEDICATIONS'],
    ['cuando me toca la pastilla de la presión', 'QUERY_MEDICATIONS'],
    ['tengo alguna alergia registrada?', 'QUERY_ALLERGIES'],
    ['soy alérgico a algo', 'QUERY_ALLERGIES'],
    ['qué enfermedades tengo registradas', 'QUERY_CONDITIONS'],
    ['muéstrame mis análisis de sangre', 'QUERY_LAB_RESULTS'],
    ['cómo salió mi colesterol', 'QUERY_LAB_RESULTS'],
    ['dame un resumen de mi expediente', 'QUERY_SUMMARY'],
    ['puedo tomar ibuprofeno junto con losartán?', 'CHECK_CONTRAINDICATION'],
    ['analiza esta receta', 'ANALYZE_DOCUMENT'],
    ['nota: hoy me dolió la cabeza por la tarde', 'SAVE_NOTE'],
    ['recuerda que la cita con el cardiólogo es el martes', 'SAVE_NOTE'],
    ['hola, cómo estás', 'GENERAL_HEALTH_QUESTION'],
  ];
  it.each(cases)('"%s" → %s', (text, intent) => {
    expect(classifyIntent(text).intent).toBe(intent);
  });

  it('forces ANALYZE_DOCUMENT when an attachment is present', () => {
    expect(classifyIntent('mira esto', { hasAttachment: true })).toEqual({ intent: 'ANALYZE_DOCUMENT', matchedBy: 'attachment' });
  });
});

describe('extractNoteBody', () => {
  it('strips the note prefix', () => {
    expect(extractNoteBody('Nota: hoy me dolió la cabeza')).toBe('hoy me dolió la cabeza');
    expect(extractNoteBody('recuerda que mañana tengo cita')).toBe('mañana tengo cita');
    expect(extractNoteBody('sin prefijo')).toBe('sin prefijo');
  });
});
