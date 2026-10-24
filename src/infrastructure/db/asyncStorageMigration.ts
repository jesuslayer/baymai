import AsyncStorage from '@react-native-async-storage/async-storage';
import { emergencyRepo, medicationsRepo, settingsRepo } from './repositories';

// Keys used by the pre-SQLite version of the app (src/storage/vault.ts).
const OLD_KEYS = {
  initialized: '@medvault/initialized',
  medications: '@medvault/medications',
  records: '@medvault/records',
  emergencyEvents: '@medvault/emergency-events',
  emergencyContacts: '@medvault/emergency-contacts',
  emergencyNumber: '@medvault/emergency-number',
};

type OldMedication = { name: string; dose: string; frequency: string; active: boolean };
type OldContact = { name: string; relationship: string; phone: string };

/** One-time move of user data from AsyncStorage into SQLite. Demo records are dropped, not migrated. */
export async function migrateFromAsyncStorage(): Promise<void> {
  if ((await settingsRepo.get('async_storage_migrated')) === 'true') return;
  try {
    const [meds, contacts, number] = await Promise.all([
      AsyncStorage.getItem(OLD_KEYS.medications),
      AsyncStorage.getItem(OLD_KEYS.emergencyContacts),
      AsyncStorage.getItem(OLD_KEYS.emergencyNumber),
    ]);
    const demoNames = new Set(['Losartán', 'Vitamina D3']);
    for (const m of (meds ? JSON.parse(meds) : []) as OldMedication[]) {
      if (demoNames.has(m.name)) continue;
      await medicationsRepo.insert({
        name: m.name, dose: m.dose, frequency: m.frequency, duration: null, route: null,
        active: m.active, source: 'user', confirmed: true, documentId: null,
      });
    }
    for (const c of (contacts ? JSON.parse(contacts) : []) as OldContact[]) {
      await emergencyRepo.saveContact({ name: c.name, relationship: c.relationship, phone: c.phone });
    }
    if (number) await emergencyRepo.setNumber(JSON.parse(number));
    await AsyncStorage.multiRemove(Object.values(OLD_KEYS));
  } catch {
    // Nothing worth blocking the app for; the old data stays in AsyncStorage.
  } finally {
    await settingsRepo.set('async_storage_migrated', 'true');
  }
}
