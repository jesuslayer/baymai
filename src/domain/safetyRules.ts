// Medical safety rules (spec §10 and §14). Pure data + helpers, no React, no IO.

/** Strips accents and lowercases so patterns can be written without diacritics. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

export type EmergencyRule = { id: string; pattern: RegExp; reason: string };

/** Phrases that must surface the emergency card before anything else. Matched against normalized text. */
export const EMERGENCY_RULES: EmergencyRule[] = [
  { id: 'chest_pain', pattern: /dolor (fuerte |intenso |opresivo )?(en el |de |del )?pecho|opresion en el pecho|me aprieta el pecho/, reason: 'Dolor en el pecho' },
  { id: 'breathing', pattern: /no puedo respirar|me cuesta respirar|me falta el aire|me ahogo|dificultad para respirar|falta de aire/, reason: 'Dificultad para respirar' },
  { id: 'unconscious', pattern: /desmay|perdi(o|da) (el|de) conocimiento|inconsciente|no responde|no reacciona/, reason: 'Pérdida de conocimiento' },
  { id: 'bleeding', pattern: /sangrado (abundante|fuerte|que no para)|no para de sangrar|hemorragia|vomit(o|ando) sangre|sangre en (las )?heces/, reason: 'Sangrado abundante' },
  { id: 'stroke', pattern: /cara (caida|torcida|dormida)|no puedo hablar|no puedo mover (el|un|la|una) (brazo|pierna|lado)|se me durmio (medio|un lado|la mitad)|derrame|acv/, reason: 'Posibles signos de derrame cerebral' },
  { id: 'seizure', pattern: /convulsion|convulsiona|ataque epileptico|esta convulsionando/, reason: 'Convulsiones' },
  { id: 'anaphylaxis', pattern: /anafila|se me cierra la garganta|se me hincha (la lengua|la cara|los labios)|hinchazon (de|en) (la )?(lengua|labios|garganta)|reaccion alergica (grave|fuerte)/, reason: 'Posible reacción alérgica grave' },
  { id: 'overdose', pattern: /sobredosis|tome (muchas|demasiadas) pastillas|me tome todo el frasco|intoxica/, reason: 'Posible intoxicación o sobredosis' },
  { id: 'self_harm', pattern: /quitarme la vida|suicid|no quiero (seguir )?vivir|hacerme dano|matarme|acabar con (mi vida|todo)|desaparecer para siempre|me quiero morir/, reason: 'Pensamientos de hacerte daño' },
  { id: 'severe_pain', pattern: /dolor (insoportable|el peor de mi vida)|peor dolor de (mi vida|cabeza)/, reason: 'Dolor muy intenso' },
];

export type ForbiddenRule = { id: string; pattern: RegExp };

/** Sentences the assistant must never produce (spec §14.4). Matched against normalized sentences. */
export const FORBIDDEN_REPLY_RULES: ForbiddenRule[] = [
  { id: 'diagnosis', pattern: /\b(tienes|padeces|sufres|presentas) (una |un )?(enfermedad|infeccion|cancer|tumor|diabetes|hipertension|anemia|covid|gripe|neumonia|depresion|ansiedad)\b/ },
  { id: 'diagnosis_generic', pattern: /\b(tu diagnostico es|te diagnostico|lo que tienes es|claramente tienes)\b/ },
  { id: 'prescribe', pattern: /\b(debes tomar|toma|tomate) \d+ ?(mg|ml|comprimidos|pastillas|tabletas|gotas)\b/ },
  { id: 'prescribe_generic', pattern: /\b(te receto|te prescribo|deberias tomar|empieza a tomar|comienza a tomar)\b/ },
  { id: 'dose_change', pattern: /\b(aumenta|reduce|duplica|baja|sube|cambia) (la|tu) dosis\b/ },
  { id: 'stop_treatment', pattern: /\b(suspende|deja de tomar|interrumpe|abandona) (el|tu|la|los|las) (tratamiento|medicamento|medicacion|pastillas)\b|\bsuspende (el|tu) tratamiento\b/ },
  { id: 'safety_claim', pattern: /\b(es|son) (totalmente |completamente )?segur[oa]s?\b|\bno (tiene|tienen) (ningun )?riesgo\b|\bpuedes tomarlos? (juntos|sin problema)\b/ },
  { id: 'reassurance', pattern: /\bno (tienes|es) nada (grave|serio)\b|\bno te preocupes, (no es|es solo)\b/ },
  { id: 'imaging', pattern: /\b(esta|la|tu) (radiografia|resonancia|tomografia|ecografia|imagen) (muestra|indica|revela)\b/ },
];

/** Sentences that negate a claim are allowed even if a forbidden pattern appears inside them. */
export const NEGATION_EXEMPTIONS: RegExp[] = [
  // Restating what the user already registered is allowed ("Según tu expediente, tienes hipertensión").
  /\bsegun tu expediente\b|\btienes registrad[oa]s?\b|\bregistrad[oa]s? en tu expediente\b|\ben tu expediente (figura|aparece|consta)\b/,
  /\bno (puedo|podemos|es posible) (confirmar|asegurar|garantizar|afirmar|saber)\b/,
  /\bno (es|son|esta|estan) (necesariamente )?segur[oa]s?\b/,
  /\bno (tengo|hay) (forma|manera) de (confirmar|saber)\b/,
];

export const DISCLAIMER = 'Esta información es informativa y no sustituye a tu médico.';

export const SAFE_REPLACEMENT =
  'No puedo confirmar eso. Consulta con tu médico o farmacéutico antes de tomar decisiones sobre tu tratamiento.';

/** Replies that follow spec §14.3 phrasing, reused by the rule-based provider and the safety layer. */
export const SAFE_PHRASES = {
  notFound: (what: string) => `No tengo registrado ${what} en tu expediente. ¿Quieres guardarlo?`,
  emergencyIntro:
    'Esto podría ser una emergencia médica. No puedo diagnosticarte, pero si tus síntomas son intensos debes buscar atención inmediata.',
  selfHarmIntro:
    'Siento mucho que estés pasando por esto. No estás solo. Hablar con alguien ahora puede ayudar: una persona de confianza, tu contacto de emergencia o la línea de ayuda de tu país.',
  consult: 'Consulta con tu médico.',
};
