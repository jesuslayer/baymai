import { defaultEmergencyNumber } from '@/src/domain/emergencyNumbers';
import type {
  Allergy, AnalysisJob, AnalysisResult, AnalysisStatus, ChatCard, ChatMessage, EmergencyContact, EmergencyEvent,
  Intent, LabResult, MedicalCondition, MedicalDocument, Medication, Note, SettingsKey,
} from '@/src/domain/types';
import { getDb, newId, nowIso } from './database';

type Row = Record<string, any>;
const bool = (v: unknown) => v === 1 || v === true;
const int = (v: boolean) => (v ? 1 : 0);

type NewRecord<T extends { id: string; createdAt: string }> = Omit<T, 'id' | 'createdAt'> & Partial<Pick<T, 'id' | 'createdAt'>>;

// ---------- settings ----------
export const settingsRepo = {
  async get(key: SettingsKey): Promise<string | null> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
    return row?.value ?? null;
  },
  async set(key: SettingsKey, value: string): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      key, value,
    );
  },
  async remove(key: SettingsKey): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM settings WHERE key = ?', key);
  },
};

// ---------- medications ----------
const mapMedication = (r: Row): Medication => ({
  id: r.id, name: r.name, dose: r.dose, frequency: r.frequency, duration: r.duration, route: r.route,
  active: bool(r.active), source: r.source, confirmed: bool(r.confirmed), documentId: r.document_id, createdAt: r.created_at,
});
export const medicationsRepo = {
  async list(onlyActive = false): Promise<Medication[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<Row>(
      `SELECT * FROM medications ${onlyActive ? 'WHERE active = 1' : ''} ORDER BY created_at DESC`,
    );
    return rows.map(mapMedication);
  },
  async insert(m: NewRecord<Medication>): Promise<Medication> {
    const db = await getDb();
    const rec: Medication = { ...m, id: m.id ?? newId(), createdAt: m.createdAt ?? nowIso() };
    await db.runAsync(
      'INSERT INTO medications (id, name, dose, frequency, duration, route, active, source, confirmed, document_id, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      rec.id, rec.name, rec.dose, rec.frequency, rec.duration, rec.route, int(rec.active), rec.source,
      int(rec.confirmed), rec.documentId, rec.createdAt,
    );
    return rec;
  },
  async setActive(id: string, active: boolean): Promise<void> {
    const db = await getDb();
    await db.runAsync('UPDATE medications SET active = ? WHERE id = ?', int(active), id);
  },
  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM medications WHERE id = ?', id);
  },
};

// ---------- allergies ----------
const mapAllergy = (r: Row): Allergy => ({
  id: r.id, substance: r.substance, reaction: r.reaction, severity: r.severity,
  source: r.source, confirmed: bool(r.confirmed), documentId: r.document_id, createdAt: r.created_at,
});
export const allergiesRepo = {
  async list(): Promise<Allergy[]> {
    const db = await getDb();
    return (await db.getAllAsync<Row>('SELECT * FROM allergies ORDER BY created_at DESC')).map(mapAllergy);
  },
  async insert(a: NewRecord<Allergy>): Promise<Allergy> {
    const db = await getDb();
    const rec: Allergy = { ...a, id: a.id ?? newId(), createdAt: a.createdAt ?? nowIso() };
    await db.runAsync(
      'INSERT INTO allergies (id, substance, reaction, severity, source, confirmed, document_id, created_at) VALUES (?,?,?,?,?,?,?,?)',
      rec.id, rec.substance, rec.reaction, rec.severity, rec.source, int(rec.confirmed), rec.documentId, rec.createdAt,
    );
    return rec;
  },
  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM allergies WHERE id = ?', id);
  },
};

// ---------- conditions ----------
const mapCondition = (r: Row): MedicalCondition => ({
  id: r.id, name: r.name, status: r.status, diagnosedAt: r.diagnosed_at,
  source: r.source, confirmed: bool(r.confirmed), documentId: r.document_id, createdAt: r.created_at,
});
export const conditionsRepo = {
  async list(): Promise<MedicalCondition[]> {
    const db = await getDb();
    return (await db.getAllAsync<Row>('SELECT * FROM conditions ORDER BY created_at DESC')).map(mapCondition);
  },
  async insert(c: NewRecord<MedicalCondition>): Promise<MedicalCondition> {
    const db = await getDb();
    const rec: MedicalCondition = { ...c, id: c.id ?? newId(), createdAt: c.createdAt ?? nowIso() };
    await db.runAsync(
      'INSERT INTO conditions (id, name, status, diagnosed_at, source, confirmed, document_id, created_at) VALUES (?,?,?,?,?,?,?,?)',
      rec.id, rec.name, rec.status, rec.diagnosedAt, rec.source, int(rec.confirmed), rec.documentId, rec.createdAt,
    );
    return rec;
  },
  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM conditions WHERE id = ?', id);
  },
};

// ---------- lab results ----------
const mapLab = (r: Row): LabResult => ({
  id: r.id, test: r.test, value: r.value, unit: r.unit, referenceRange: r.reference_range, takenAt: r.taken_at,
  source: r.source, confirmed: bool(r.confirmed), documentId: r.document_id, createdAt: r.created_at,
});
export const labResultsRepo = {
  async list(): Promise<LabResult[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<Row>('SELECT * FROM lab_results ORDER BY COALESCE(taken_at, created_at) DESC');
    return rows.map(mapLab);
  },
  async insert(l: NewRecord<LabResult>): Promise<LabResult> {
    const db = await getDb();
    const rec: LabResult = { ...l, id: l.id ?? newId(), createdAt: l.createdAt ?? nowIso() };
    await db.runAsync(
      'INSERT INTO lab_results (id, test, value, unit, reference_range, taken_at, source, confirmed, document_id, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
      rec.id, rec.test, rec.value, rec.unit, rec.referenceRange, rec.takenAt, rec.source, int(rec.confirmed),
      rec.documentId, rec.createdAt,
    );
    return rec;
  },
  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM lab_results WHERE id = ?', id);
  },
};

// ---------- notes ----------
export const notesRepo = {
  async list(): Promise<Note[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<Row>('SELECT * FROM notes ORDER BY created_at DESC');
    return rows.map(r => ({ id: r.id, content: r.content, createdAt: r.created_at }));
  },
  async insert(content: string): Promise<Note> {
    const db = await getDb();
    const rec: Note = { id: newId(), content, createdAt: nowIso() };
    await db.runAsync('INSERT INTO notes (id, content, created_at) VALUES (?,?,?)', rec.id, rec.content, rec.createdAt);
    return rec;
  },
};

// ---------- documents ----------
const mapDocument = (r: Row): MedicalDocument => ({
  id: r.id, name: r.name, mimeType: r.mime_type, uri: r.uri, size: r.size, kind: r.kind, createdAt: r.created_at,
});
export const documentsRepo = {
  async list(): Promise<MedicalDocument[]> {
    const db = await getDb();
    return (await db.getAllAsync<Row>('SELECT * FROM documents ORDER BY created_at DESC')).map(mapDocument);
  },
  async get(id: string): Promise<MedicalDocument | null> {
    const db = await getDb();
    const r = await db.getFirstAsync<Row>('SELECT * FROM documents WHERE id = ?', id);
    return r ? mapDocument(r) : null;
  },
  async insert(d: Omit<MedicalDocument, 'id' | 'createdAt'> & Partial<Pick<MedicalDocument, 'id'>>): Promise<MedicalDocument> {
    const db = await getDb();
    const rec: MedicalDocument = { ...d, id: d.id ?? newId(), createdAt: nowIso() };
    await db.runAsync(
      'INSERT INTO documents (id, name, mime_type, uri, size, kind, created_at) VALUES (?,?,?,?,?,?,?)',
      rec.id, rec.name, rec.mimeType, rec.uri, rec.size, rec.kind, rec.createdAt,
    );
    return rec;
  },
  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM documents WHERE id = ?', id);
  },
};

// ---------- analysis jobs ----------
const mapJob = (r: Row): AnalysisJob => ({
  id: r.id, documentId: r.document_id, status: r.status, providerUsed: r.provider_used,
  result: r.result_json ? (JSON.parse(r.result_json) as AnalysisResult) : null,
  error: r.error, durationMs: r.duration_ms, createdAt: r.created_at, updatedAt: r.updated_at,
});
type JobPatch = Partial<Pick<AnalysisJob, 'status' | 'providerUsed' | 'result' | 'error' | 'durationMs'>>;
export const analysisRepo = {
  async get(id: string): Promise<AnalysisJob | null> {
    const db = await getDb();
    const r = await db.getFirstAsync<Row>('SELECT * FROM analysis_jobs WHERE id = ?', id);
    return r ? mapJob(r) : null;
  },
  /** Newest job per document. */
  async latestByDocument(): Promise<Record<string, AnalysisJob>> {
    const db = await getDb();
    const rows = await db.getAllAsync<Row>('SELECT * FROM analysis_jobs ORDER BY created_at ASC');
    const out: Record<string, AnalysisJob> = {};
    for (const r of rows) out[r.document_id] = mapJob(r);
    return out;
  },
  async create(documentId: string, status: AnalysisStatus = 'DRAFT'): Promise<AnalysisJob> {
    const db = await getDb();
    const ts = nowIso();
    const rec: AnalysisJob = {
      id: newId(), documentId, status, providerUsed: null, result: null, error: null, durationMs: null,
      createdAt: ts, updatedAt: ts,
    };
    await db.runAsync(
      'INSERT INTO analysis_jobs (id, document_id, status, created_at, updated_at) VALUES (?,?,?,?,?)',
      rec.id, rec.documentId, rec.status, ts, ts,
    );
    return rec;
  },
  async update(id: string, patch: JobPatch): Promise<void> {
    const db = await getDb();
    const sets: string[] = ['updated_at = ?'];
    const params: (string | number | null)[] = [nowIso()];
    if (patch.status !== undefined) { sets.push('status = ?'); params.push(patch.status); }
    if (patch.providerUsed !== undefined) { sets.push('provider_used = ?'); params.push(patch.providerUsed); }
    if (patch.result !== undefined) { sets.push('result_json = ?'); params.push(patch.result ? JSON.stringify(patch.result) : null); }
    if (patch.error !== undefined) { sets.push('error = ?'); params.push(patch.error); }
    if (patch.durationMs !== undefined) { sets.push('duration_ms = ?'); params.push(patch.durationMs); }
    params.push(id);
    await db.runAsync(`UPDATE analysis_jobs SET ${sets.join(', ')} WHERE id = ?`, ...params);
  },
};

// ---------- chat ----------
const mapMessage = (r: Row): ChatMessage => ({
  id: r.id, role: r.role, content: r.content, intent: (r.intent as Intent) ?? null,
  card: r.card_json ? (JSON.parse(r.card_json) as ChatCard) : null, createdAt: r.created_at,
});
export const chatRepo = {
  async list(limit = 200): Promise<ChatMessage[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<Row>(
      'SELECT * FROM (SELECT * FROM chat_messages ORDER BY created_at DESC LIMIT ?) ORDER BY created_at ASC',
      limit,
    );
    return rows.map(mapMessage);
  },
  async insert(m: Omit<ChatMessage, 'id' | 'createdAt'>): Promise<ChatMessage> {
    const db = await getDb();
    const rec: ChatMessage = { ...m, id: newId(), createdAt: nowIso() };
    await db.runAsync(
      'INSERT INTO chat_messages (id, role, content, intent, card_json, created_at) VALUES (?,?,?,?,?,?)',
      rec.id, rec.role, rec.content, rec.intent, rec.card ? JSON.stringify(rec.card) : null, rec.createdAt,
    );
    return rec;
  },
  async update(id: string, content: string, card?: ChatCard | null): Promise<void> {
    const db = await getDb();
    if (card === undefined) {
      await db.runAsync('UPDATE chat_messages SET content = ? WHERE id = ?', content, id);
    } else {
      await db.runAsync(
        'UPDATE chat_messages SET content = ?, card_json = ? WHERE id = ?',
        content, card ? JSON.stringify(card) : null, id,
      );
    }
  },
  async clear(): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM chat_messages');
  },
};

// ---------- emergency ----------
const mapContact = (r: Row): EmergencyContact => ({
  id: r.id, name: r.name, relationship: r.relationship, phone: r.phone, createdAt: r.created_at,
});
export const emergencyRepo = {
  async getNumber(): Promise<string> {
    return (await settingsRepo.get('emergency_number')) ?? defaultEmergencyNumber();
  },
  setNumber(n: string): Promise<void> {
    return settingsRepo.set('emergency_number', n);
  },
  async contacts(): Promise<EmergencyContact[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<Row>('SELECT * FROM emergency_contacts ORDER BY created_at DESC LIMIT 2');
    return rows.map(mapContact);
  },
  /** Keeps at most two contacts: the newest replaces the oldest. */
  async saveContact(c: Omit<EmergencyContact, 'id' | 'createdAt'>): Promise<void> {
    const db = await getDb();
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        'INSERT INTO emergency_contacts (id, name, relationship, phone, created_at) VALUES (?,?,?,?,?)',
        newId(), c.name, c.relationship, c.phone, nowIso(),
      );
      await db.runAsync(
        'DELETE FROM emergency_contacts WHERE id NOT IN (SELECT id FROM emergency_contacts ORDER BY created_at DESC LIMIT 2)',
      );
    });
  },
  async removeContact(id: string): Promise<void> {
    const db = await getDb();
    await db.runAsync('DELETE FROM emergency_contacts WHERE id = ?', id);
  },
  async events(): Promise<EmergencyEvent[]> {
    const db = await getDb();
    const rows = await db.getAllAsync<Row>('SELECT * FROM emergency_events ORDER BY created_at DESC LIMIT 50');
    return rows.map(r => ({ id: r.id, action: r.action, number: r.number, createdAt: r.created_at }));
  },
  async addEvent(action: EmergencyEvent['action'], number: string | null): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      'INSERT INTO emergency_events (id, action, number, created_at) VALUES (?,?,?,?)',
      newId(), action, number, nowIso(),
    );
  },
};
