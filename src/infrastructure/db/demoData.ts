import { allergiesRepo, conditionsRepo, labResultsRepo, medicationsRepo, settingsRepo } from './repositories';

/** Sample records for exploring the app. Loaded only when the user asks for it in Ajustes. */
export async function loadDemoData(): Promise<void> {
  const base = { source: 'demo' as const, confirmed: true, documentId: null };
  await medicationsRepo.insert({ ...base, name: 'Losartán', dose: '50 mg', frequency: 'Cada 24 horas', duration: null, route: 'Oral', active: true });
  await medicationsRepo.insert({ ...base, name: 'Vitamina D3', dose: '1000 UI', frequency: 'Una vez al día', duration: null, route: 'Oral', active: true });
  await allergiesRepo.insert({ ...base, substance: 'Penicilina', reaction: 'Erupción cutánea', severity: 'Moderada' });
  await conditionsRepo.insert({ ...base, name: 'Hipertensión arterial', status: 'En tratamiento', diagnosedAt: '2024-03-10' });
  await labResultsRepo.insert({ ...base, test: 'Colesterol total', value: '195', unit: 'mg/dL', referenceRange: '< 200', takenAt: '2026-08-12' });
  await labResultsRepo.insert({ ...base, test: 'Glucosa en ayunas', value: '92', unit: 'mg/dL', referenceRange: '70-99', takenAt: '2026-08-12' });
  await settingsRepo.set('demo_loaded', 'true');
}
