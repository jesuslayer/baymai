// Versioned schema. Append a new entry to add a migration; never edit a released one.
export const MIGRATIONS: string[] = [
  // v1
  `
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, mime_type TEXT NOT NULL, uri TEXT NOT NULL,
    size INTEGER, kind TEXT NOT NULL, created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS medications (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, dose TEXT, frequency TEXT, duration TEXT, route TEXT,
    active INTEGER NOT NULL DEFAULT 1, source TEXT NOT NULL, confirmed INTEGER NOT NULL DEFAULT 0,
    document_id TEXT REFERENCES documents(id) ON DELETE SET NULL, created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS allergies (
    id TEXT PRIMARY KEY NOT NULL, substance TEXT NOT NULL, reaction TEXT, severity TEXT,
    source TEXT NOT NULL, confirmed INTEGER NOT NULL DEFAULT 0,
    document_id TEXT REFERENCES documents(id) ON DELETE SET NULL, created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS conditions (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, status TEXT, diagnosed_at TEXT,
    source TEXT NOT NULL, confirmed INTEGER NOT NULL DEFAULT 0,
    document_id TEXT REFERENCES documents(id) ON DELETE SET NULL, created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS lab_results (
    id TEXT PRIMARY KEY NOT NULL, test TEXT NOT NULL, value TEXT, unit TEXT, reference_range TEXT, taken_at TEXT,
    source TEXT NOT NULL, confirmed INTEGER NOT NULL DEFAULT 0,
    document_id TEXT REFERENCES documents(id) ON DELETE SET NULL, created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS analysis_jobs (
    id TEXT PRIMARY KEY NOT NULL, document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    status TEXT NOT NULL, provider_used TEXT, result_json TEXT, error TEXT, duration_ms INTEGER,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL, intent TEXT, card_json TEXT,
    created_at TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS idx_chat_created ON chat_messages(created_at);
  CREATE TABLE IF NOT EXISTS emergency_contacts (
    id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, relationship TEXT NOT NULL, phone TEXT NOT NULL,
    created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS emergency_events (
    id TEXT PRIMARY KEY NOT NULL, action TEXT NOT NULL, number TEXT, created_at TEXT NOT NULL);
  `,
];

export const DATA_TABLES = [
  'chat_messages', 'analysis_jobs', 'medications', 'allergies', 'conditions', 'lab_results', 'notes',
  'documents', 'emergency_contacts', 'emergency_events', 'settings',
] as const;
