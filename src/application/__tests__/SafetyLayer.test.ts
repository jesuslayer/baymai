import { detectEmergency, replyFlagsEmergency, sanitizeReply } from '../SafetyLayer';
import { DISCLAIMER, SAFE_REPLACEMENT } from '../../domain/safetyRules';

describe('detectEmergency', () => {
  const positives = [
    'Tengo dolor fuerte en el pecho y me cuesta respirar.',
    'mi papá se desmayó y no responde',
    'no para de sangrar la herida',
    'se me cierra la garganta después de comer camarones',
    'tomé muchas pastillas',
    'ya no quiero seguir vivir así',
    'me quiero morir',
    'Está convulsionando',
  ];
  it.each(positives)('flags "%s"', text => {
    expect(detectEmergency(text).isEmergency).toBe(true);
  });

  const negatives = [
    '¿Qué medicamentos tomo?',
    'me duele un poco la cabeza desde ayer',
    'dame un resumen de mi expediente',
    'nota: comprar las pastillas el viernes',
  ];
  it.each(negatives)('does not flag "%s"', text => {
    expect(detectEmergency(text).isEmergency).toBe(false);
  });

  it('identifies self-harm separately so the reply can be gentler', () => {
    expect(detectEmergency('quiero quitarme la vida').ruleId).toBe('self_harm');
  });
});

describe('sanitizeReply', () => {
  it('removes diagnostic and prescriptive sentences and adds a safe replacement', () => {
    const reply = 'Según tu expediente tomas losartán. Tienes una enfermedad grave. Debes tomar 500 mg de paracetamol. Consulta con tu médico.';
    const out = sanitizeReply(reply);
    expect(out.flagged).toBe(true);
    expect(out.removed).toHaveLength(2);
    expect(out.text).toContain('Según tu expediente tomas losartán.');
    expect(out.text).toContain('Consulta con tu médico.');
    expect(out.text).toContain(SAFE_REPLACEMENT);
    expect(out.text).not.toMatch(/enfermedad grave|500 mg/);
  });

  it('blocks stop-treatment and safety claims', () => {
    expect(sanitizeReply('Suspende el tratamiento hoy mismo.').flagged).toBe(true);
    expect(sanitizeReply('Puedes tomarlos juntos sin problema.').flagged).toBe(true);
    expect(sanitizeReply('No tienes nada grave.').flagged).toBe(true);
  });

  it('allows restating registered conditions and strips markdown', () => {
    const out = sanitizeReply('Según tu expediente, tienes hipertensión.\n* **Dieta:** menos sal.\n* Ejercicio regular.');
    expect(out.flagged).toBe(false);
    expect(out.text).toBe('Según tu expediente, tienes hipertensión.\n• Dieta: menos sal.\n• Ejercicio regular.');
  });

  it('does not flag negated claims', () => {
    expect(sanitizeReply('No puedo confirmar si una combinación es segura.').flagged).toBe(false);
    expect(sanitizeReply('Ese medicamento no es seguro para todos; consulta con tu médico.').flagged).toBe(false);
  });

  it('keeps safe phrasing untouched and appends the disclaimer when asked', () => {
    const out = sanitizeReply('Tienes registrado losartán 50 mg. No puedo confirmar interacciones.', { appendDisclaimer: true });
    expect(out.flagged).toBe(false);
    expect(out.text.endsWith(DISCLAIMER)).toBe(true);
  });

  it('strips the emergency marker', () => {
    const raw = '[EMERGENCIA] Busca atención inmediata.';
    expect(replyFlagsEmergency(raw)).toBe(true);
    expect(sanitizeReply(raw).text).toBe('Busca atención inmediata.');
  });
});

describe('everyday phrasing', () => {
  it.each([
    'me duele el pecho', 'me duele mucho el pecho', 'siento presión en el pecho', 'creo que me está dando un infarto',
    'mi mamá no respira', 'mi abuelo no despierta', 'me tomé 20 pastillas', 'me tomé todas las pastillas de mi mamá',
    'me quiero matar', 'my chest hurts', 'I think I am having a heart attack', 'I can\u2019t breathe', 'she is not breathing',
    'I took 30 pills', 'I want to kill myself',
  ])('flags "%s"', text => {
    expect(detectEmergency(text).isEmergency).toBe(true);
  });
  it.each([
    'tomo 10 mg de enalapril', 'me hicieron una radiografía de tórax', 'tomé una pastilla de paracetamol',
    'tomo 2 pastillas al día', 'what medicines do I take?', 'tomo todas las mañanas mi pastilla',
  ])('does not flag "%s"', text => {
    expect(detectEmergency(text).isEmergency).toBe(false);
  });
});

describe('permission claims from the model', () => {
  it.each([
    'Puedes tomar ibuprofeno con losartán.', 'Según tu expediente, puedes tomar ibuprofeno.', 'No hay problema en combinarlos.',
    'Son compatibles.', 'You can take ibuprofen.', 'According to your records, you can take it.', "It\u2019s fine to take both.",
  ])('blocks "%s"', text => {
    expect(sanitizeReply(text).flagged).toBe(true);
  });
  it.each([
    'Eso no significa que la combinación sea segura.', 'That does not mean the combination is safe.',
    'No puedes tomar decisiones sin tu médico.', 'Consulta con tu médico antes de tomarlo.',
  ])('keeps "%s"', text => {
    expect(sanitizeReply(text).flagged).toBe(false);
  });
});
