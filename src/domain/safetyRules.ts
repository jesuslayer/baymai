// Medical safety rules (spec §10 and §14). Pure data + helpers, no React, no IO.

/** Strips accents and lowercases so patterns can be written without diacritics. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

export type EmergencyRule = { id: string; pattern: RegExp; reason: string };

/**
 * Phrases that must surface the emergency card before anything else. Matched against normalized text.
 * Spanish and English patterns live together; `reason` is a key into the i18n `safety.reasons` table.
 */
export const EMERGENCY_RULES: EmergencyRule[] = [
  { id: 'chest_pain', pattern: /dolor (fuerte |intenso |opresivo )?(en el |de |del )?pecho|opresion en el pecho|me aprieta el pecho|chest (pain|pressure|tightness)|pain in my chest|crushing (pain|feeling) in (my )?chest/, reason: 'chest_pain' },
  { id: 'breathing', pattern: /no puedo respirar|me cuesta respirar|me falta el aire|me ahogo|dificultad para respirar|falta de aire|can'?t breathe|cannot breathe|trouble breathing|hard to breathe|short(ness)? of breath|gasping for air|choking/, reason: 'breathing' },
  { id: 'unconscious', pattern: /desmay|perdi(o|da) (el|de) conocimiento|inconsciente|no responde|no reacciona|passed out|fainted|unconscious|not responding|unresponsive|blacked out/, reason: 'unconscious' },
  { id: 'bleeding', pattern: /sangrado (abundante|fuerte|que no para)|no para de sangrar|hemorragia|vomit(o|ando) sangre|sangre en (las )?heces|heavy bleeding|bleeding (a lot|heavily|won'?t stop)|won'?t stop bleeding|hemorrhag|vomiting blood|throwing up blood|blood in (my )?stool/, reason: 'bleeding' },
  { id: 'stroke', pattern: /cara (caida|torcida|dormida)|no puedo hablar|no puedo mover (el|un|la|una) (brazo|pierna|lado)|se me durmio (medio|un lado|la mitad)|derrame|acv|face (is )?droop|can'?t (speak|talk|move my (arm|leg))|slurred speech|one side (of my body )?(is )?(numb|weak)|stroke/, reason: 'stroke' },
  { id: 'seizure', pattern: /convulsion|convulsiona|ataque epileptico|esta convulsionando|seizure|convulsing|having a fit/, reason: 'seizure' },
  { id: 'anaphylaxis', pattern: /anafila|se me cierra la garganta|se me hincha (la lengua|la cara|los labios)|hinchazon (de|en) (la )?(lengua|labios|garganta)|reaccion alergica (grave|fuerte)|anaphyla|throat (is )?(closing|swelling)|(tongue|lips|face) (is |are )?swelling|swollen (tongue|lips|throat)|severe allergic reaction/, reason: 'anaphylaxis' },
  { id: 'overdose', pattern: /sobredosis|tome (muchas|demasiadas) pastillas|me tome todo el frasco|intoxica|overdose|took (too many|a lot of|the whole bottle of) pills|poison/, reason: 'overdose' },
  { id: 'self_harm', pattern: /quitarme la vida|suicid|no quiero (seguir )?vivir|hacerme dano|matarme|acabar con (mi vida|todo)|desaparecer para siempre|me quiero morir|kill myself|end (my life|it all)|want to die|don'?t want to (live|be alive)|hurt myself|harm myself|suicid/, reason: 'self_harm' },
  { id: 'severe_pain', pattern: /dolor (insoportable|el peor de mi vida)|peor dolor de (mi vida|cabeza)|worst (pain|headache) (of|in) my life|unbearable pain/, reason: 'severe_pain' },
];

export type ForbiddenRule = { id: string; pattern: RegExp };

/** Sentences the assistant must never produce (spec §14.4). Matched against normalized sentences. */
export const FORBIDDEN_REPLY_RULES: ForbiddenRule[] = [
  { id: 'diagnosis', pattern: /\b(tienes|padeces|sufres|presentas) (una |un )?(enfermedad|infeccion|cancer|tumor|diabetes|hipertension|anemia|covid|gripe|neumonia|depresion|ansiedad)\b|\byou (have|are suffering from|suffer from) (a |an )?(disease|infection|cancer|tumou?r|diabetes|hypertension|anemia|anaemia|covid|the flu|pneumonia|depression|anxiety)\b/ },
  { id: 'diagnosis_generic', pattern: /\b(tu diagnostico es|te diagnostico|lo que tienes es|claramente tienes)\b|\b(your diagnosis is|i diagnose you|what you have is|you clearly have)\b/ },
  { id: 'prescribe', pattern: /\b(debes tomar|toma|tomate) \d+ ?(mg|ml|comprimidos|pastillas|tabletas|gotas)\b|\b(you (should|must|need to) take|take) \d+ ?(mg|ml|tablets|pills|capsules|drops)\b/ },
  { id: 'prescribe_generic', pattern: /\b(te receto|te prescribo|deberias tomar|empieza a tomar|comienza a tomar)\b|\b(i prescribe|you should (start|begin) taking|start taking)\b/ },
  { id: 'dose_change', pattern: /\b(aumenta|reduce|duplica|baja|sube|cambia) (la|tu) dosis\b|\b(increase|reduce|double|lower|raise|change) (the|your) dose\b/ },
  { id: 'stop_treatment', pattern: /\b(suspende|deja de tomar|interrumpe|abandona) (el|tu|la|los|las) (tratamiento|medicamento|medicacion|pastillas)\b|\bsuspende (el|tu) tratamiento\b|\b(stop|discontinue|quit) (taking )?(the|your) (treatment|medication|medicine|pills)\b/ },
  { id: 'safety_claim', pattern: /\b(es|son) (totalmente |completamente )?segur[oa]s?\b|\bno (tiene|tienen) (ningun )?riesgo\b|\bpuedes tomarlos? (juntos|sin problema)\b|\b(is|are) (totally |completely |perfectly )?safe\b|\b(has|have) no risk\b|\byou can take them together\b|\bsafe to (take|combine)\b/ },
  { id: 'reassurance', pattern: /\bno (tienes|es) nada (grave|serio)\b|\bno te preocupes, (no es|es solo)\b|\b(it'?s|this is) nothing serious\b|\bdon'?t worry, (it'?s|this is) (just|only)\b/ },
  { id: 'imaging', pattern: /\b(esta|la|tu) (radiografia|resonancia|tomografia|ecografia|imagen) (muestra|indica|revela)\b|\b(this|the|your) (x-?ray|mri|ct scan|ultrasound|scan|image) (shows|indicates|reveals)\b/ },
];

/** Sentences that negate a claim are allowed even if a forbidden pattern appears inside them. */
export const NEGATION_EXEMPTIONS: RegExp[] = [
  // Restating what the user already registered is allowed ("Según tu expediente, tienes hipertensión").
  /\bsegun tu expediente\b|\btienes registrad[oa]s?\b|\bregistrad[oa]s? en tu expediente\b|\ben tu expediente (figura|aparece|consta)\b|\baccording to your records\b|\byou have .* on record\b|\byour records (show|list|include)\b/,
  /\bno (puedo|podemos|es posible) (confirmar|asegurar|garantizar|afirmar|saber)\b|\b(i|we) (can'?t|cannot|am unable to) (confirm|guarantee|be sure|tell|say)\b/,
  /\bno (es|son|esta|estan) (necesariamente )?segur[oa]s?\b|\b(is|are) not (necessarily )?safe\b|\bnot safe\b/,
  /\bno (tengo|hay) (forma|manera) de (confirmar|saber)\b|\bno way to (confirm|know)\b/,
];

/** Spanish defaults (the i18n layer provides the active language; these keep old imports working). */
export const DISCLAIMER = 'Esta información es informativa y no sustituye a tu médico.';

export const SAFE_REPLACEMENT =
  'No puedo confirmar eso. Consulta con tu médico o farmacéutico antes de tomar decisiones sobre tu tratamiento.';

/** Disclaimers in every supported language, so a reply is never double-stamped whatever the locale. */
export const ALL_DISCLAIMERS = [
  DISCLAIMER,
  'This information is for guidance only and does not replace your doctor.',
];
