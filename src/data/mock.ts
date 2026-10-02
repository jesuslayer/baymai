export type Medication = { name: string; dose: string; frequency: string; active: boolean };
export type MedicalRecord = { label: string; value: string; meta: string };
export const medications: Medication[] = [
  { name: 'Losartán', dose: '50 mg', frequency: 'Cada 24 horas', active: true },
  { name: 'Vitamina D3', dose: '1000 UI', frequency: 'Una vez al día', active: true },
];
export const records: MedicalRecord[] = [
  { label: 'Alergias', value: 'Penicilina', meta: 'Reacción registrada: erupción' },
  { label: 'Último laboratorio', value: 'Perfil lipídico', meta: '12 de agosto de 2026' },
  { label: 'Condición', value: 'Hipertensión', meta: 'Registrada por el usuario' },
];
