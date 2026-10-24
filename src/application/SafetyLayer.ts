import {
  DISCLAIMER, EMERGENCY_RULES, FORBIDDEN_REPLY_RULES, NEGATION_EXEMPTIONS, SAFE_REPLACEMENT, normalize,
} from '@/src/domain/safetyRules';

export type EmergencyCheck = { isEmergency: boolean; reason: string | null; ruleId: string | null };

/** Pre-check on the user's message. Runs before any intent routing or model call. */
export function detectEmergency(text: string): EmergencyCheck {
  const n = normalize(text);
  for (const rule of EMERGENCY_RULES) {
    if (rule.pattern.test(n)) return { isEmergency: true, reason: rule.reason, ruleId: rule.id };
  }
  return { isEmergency: false, reason: null, ruleId: null };
}

export type SanitizedReply = { text: string; removed: string[]; flagged: boolean };

/** Small models ignore "no markdown"; turn the common bits into plain text the chat can show. */
export function stripMarkdown(text: string): string {
  return text
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/(^|[^*])\*(?!\s)([^*\n]+?)\*(?!\*)/g, '$1$2')
    .replace(/^\s*[*\-•]\s+/gm, '• ')
    .replace(/`([^`\n]+)`/g, '$1');
}

const SENTENCE_SPLIT = /(?<=[.!?…])\s+/;

/**
 * Post-check on the assistant's reply. Drops sentences that diagnose, prescribe, change doses,
 * stop treatments or claim safety; replaces them with a single safe sentence.
 * Also strips the `[EMERGENCIA]` marker the model may emit.
 */
export function sanitizeReply(reply: string, options: { appendDisclaimer?: boolean } = {}): SanitizedReply {
  const cleaned = stripMarkdown(reply.replace(/\[EMERGENCIA\]\s*/g, '')).trim();
  const removed: string[] = [];
  // Work line by line so bullet lists and paragraphs keep their line breaks.
  const keptLines = cleaned.split(/\n/).map(line => {
    const sentences = line.split(SENTENCE_SPLIT).filter(s => s.trim().length > 0);
    const kept: string[] = [];
    for (const sentence of sentences) {
      const n = normalize(sentence);
      const exempt = NEGATION_EXEMPTIONS.some(rule => rule.test(n));
      const hit = exempt ? undefined : FORBIDDEN_REPLY_RULES.find(rule => rule.pattern.test(n));
      if (hit) removed.push(sentence.trim());
      else kept.push(sentence.trim());
    }
    return kept.join(' ');
  });
  if (removed.length) keptLines.push(SAFE_REPLACEMENT);
  let text = keptLines
    .map(l => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (options.appendDisclaimer && !text.includes(DISCLAIMER)) text = `${text}\n\n${DISCLAIMER}`;
  return { text, removed, flagged: removed.length > 0 };
}

/** Marker the model is instructed to emit on the first line when it detects an emergency itself. */
export function replyFlagsEmergency(reply: string): boolean {
  return /^\s*\[EMERGENCIA\]/.test(reply);
}
