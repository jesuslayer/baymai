import type { Allergy, LabResult, MedicalCondition, Medication } from '@/src/domain/types';
import { allergiesRepo, conditionsRepo, labResultsRepo, medicationsRepo } from '@/src/infrastructure/db/repositories';
import { t } from '@/src/i18n';

export type PatientContext = {
  medications: Medication[];
  allergies: Allergy[];
  conditions: MedicalCondition[];
  labs: LabResult[];
  /** Compact block for the model prompt, in the active language. Confirmed records only. */
  text: string;
  isEmpty: boolean;
};

const MAX_PER_SECTION = 12;

export const formatMedication = (m: Medication) =>
  [m.name, m.dose, m.frequency, m.route, m.active ? null : t('context.inactive')].filter(Boolean).join(' · ');
export const formatAllergy = (a: Allergy) =>
  [a.substance, a.reaction, a.severity].filter(Boolean).join(' · ');
export const formatCondition = (c: MedicalCondition) =>
  [c.name, c.status, c.diagnosedAt ? t('context.since', { date: c.diagnosedAt }) : null].filter(Boolean).join(' · ');
export const formatLab = (l: LabResult) =>
  [l.takenAt, `${l.test}${l.value ? `: ${l.value}${l.unit ? ` ${l.unit}` : ''}` : ''}`, l.referenceRange ? t('context.ref', { range: l.referenceRange }) : null]
    .filter(Boolean)
    .join(' ');

function section(title: string, lines: string[]): string {
  if (!lines.length) return `${title}: ${t('context.none')}`;
  const shown = lines.slice(0, MAX_PER_SECTION).map(l => `- ${l}`);
  if (lines.length > MAX_PER_SECTION) shown.push(`- ${t('context.more', { count: lines.length - MAX_PER_SECTION })}`);
  return `${title}:\n${shown.join('\n')}`;
}

export async function buildPatientContext(): Promise<PatientContext> {
  const [medications, allergies, conditions, labs] = await Promise.all([
    medicationsRepo.list(),
    allergiesRepo.list(),
    conditionsRepo.list(),
    labResultsRepo.list(),
  ]);
  const confirmed = {
    medications: medications.filter(m => m.confirmed),
    allergies: allergies.filter(a => a.confirmed),
    conditions: conditions.filter(c => c.confirmed),
    labs: labs.filter(l => l.confirmed),
  };
  const text = [
    section(t('context.medications'), confirmed.medications.map(formatMedication)),
    section(t('context.allergies'), confirmed.allergies.map(formatAllergy)),
    section(t('context.conditions'), confirmed.conditions.map(formatCondition)),
    section(t('context.labs'), confirmed.labs.map(formatLab)),
  ].join('\n');
  const isEmpty = !confirmed.medications.length && !confirmed.allergies.length && !confirmed.conditions.length && !confirmed.labs.length;
  return { ...confirmed, text, isEmpty };
}
