import AsyncStorage from '@react-native-async-storage/async-storage';
import { medications as seedMedications, records as seedRecords, Medication, MedicalRecord } from '@/src/data/mock';

const KEYS = { initialized: '@medvault/initialized', medications: '@medvault/medications', records: '@medvault/records', emergencyEvents: '@medvault/emergency-events', emergencyContacts: '@medvault/emergency-contacts', emergencyNumber: '@medvault/emergency-number' } as const;
export type EmergencyEvent = { id: string; action: 'dialer' | 'contact'; number?: string; createdAt: string };
export type EmergencyContact = { id: string; name: string; relationship: string; phone: string };

async function read<T>(key: string, fallback: T): Promise<T> {
  const value = await AsyncStorage.getItem(key);
  return value ? JSON.parse(value) as T : fallback;
}
async function initializeDemoData() {
  const initialized = await AsyncStorage.getItem(KEYS.initialized);
  if (initialized) return;
  await AsyncStorage.multiSet([
    [KEYS.medications, JSON.stringify(seedMedications)],
    [KEYS.records, JSON.stringify(seedRecords)],
    [KEYS.initialized, 'true'],
  ]);
}
export const vaultStore = {
  getMedications: async () => { await initializeDemoData(); return read<Medication[]>(KEYS.medications, []); },
  getRecords: async () => { await initializeDemoData(); return read<MedicalRecord[]>(KEYS.records, []); },
  getEmergencyEvents: () => read<EmergencyEvent[]>(KEYS.emergencyEvents, []),
  addMedication: async (medication: Medication) => {
    await initializeDemoData();
    const medications = await read<Medication[]>(KEYS.medications, []);
    await AsyncStorage.setItem(KEYS.medications, JSON.stringify([medication, ...medications]));
  },
  addEmergencyEvent: async (event: EmergencyEvent) => {
    const events = await read<EmergencyEvent[]>(KEYS.emergencyEvents, []);
    await AsyncStorage.setItem(KEYS.emergencyEvents, JSON.stringify([event, ...events]));
  },
  getEmergencyContacts: () => read<EmergencyContact[]>(KEYS.emergencyContacts, []),
  saveEmergencyContact: async (contact: EmergencyContact) => {
    const contacts = await read<EmergencyContact[]>(KEYS.emergencyContacts, []);
    const withoutCurrent = contacts.filter(item => item.id !== contact.id);
    await AsyncStorage.setItem(KEYS.emergencyContacts, JSON.stringify([contact, ...withoutCurrent].slice(0, 2)));
  },
  getEmergencyNumber: () => read<string>(KEYS.emergencyNumber, '911'),
  setEmergencyNumber: (number: string) => AsyncStorage.setItem(KEYS.emergencyNumber, number),
  clearLocalData: () => AsyncStorage.multiRemove([KEYS.medications, KEYS.records, KEYS.emergencyEvents, KEYS.emergencyContacts, KEYS.emergencyNumber]),
};
