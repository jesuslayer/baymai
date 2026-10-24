import type { Allergy, LabResult, MedicalCondition, Medication } from '@/src/domain/types';
import { allergiesRepo, conditionsRepo, labResultsRepo, medicationsRepo } from '@/src/infrastructure/db/repositories';

export type PatientContext = {
  medications: Medication[];
  allergies: Allergy[];
  conditions: MedicalCondition[];
  labs: LabResult[];
  /** Compact Spanish block for the model prompt. Confirmed records only. */
  text: string;
  isEmpty: boolean;
};

const MAX_PER_SECTION = 12;

export const formatMedication = (m: Medication) =>
  [m.name, m.dose, m.frequency, m.route, m.active ? null : '(inactivo)'].filter(Boolean).join(' · ');
export const formatAllergy = (a: Allergy) =>
  [a.substance, a.reaction, a.severity].filter(Boolean).join(' · ');
export const formatCondition = (c: MedicalCondition) =>
  [c.name, c.status, c.diagnosedAt ? `desde ${c.diagnosedAt}` : null].filter(Boolean).join(' · ');
export const formatLab = (l: LabResult) =>
  [l.takenAt, `${l.test}${l.value ? `: ${l.value}${l.unit ? ` ${l.unit}` : ''}` : ''}`, l.referenceRange ? `(ref. ${l.referenceRange})` : null]
    .filter(Boolean)
    .join(' ');

function section(title: string, lines: string[]): string {
  if (!lines.length) return `${title}: sin registros.`;
  const shown = lines.slice(0, MAX_PER_SECTION).map(l => `- ${l}`);
  if (lines.length > MAX_PER_SECTION) shown.push(`- (+${lines.length - MAX_PER_SECTION} más)`);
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
    section('Medicamentos', confirmed.medications.map(formatMedication)),
    section('Alergias', confirmed.allergies.map(formatAllergy)),
    section('Condiciones', confirmed.conditions.map(formatCondition)),
    section('Laboratorios', confirmed.labs.map(formatLab)),
  ].join('\n');
  const isEmpty = !confirmed.medications.length && !confirmed.allergies.length && !confirmed.conditions.length && !confirmed.labs.length;
  return { ...confirmed, text, isEmpty };
}
