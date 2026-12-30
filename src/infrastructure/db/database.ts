import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { DATA_TABLES, MIGRATIONS } from './migrations';

const DB_NAME = 'baymai.db';
const KEY_NAME = 'baymai.db.key';

export type DatabaseInfo = { encrypted: boolean; version: number };

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let info: DatabaseInfo = { encrypted: false, version: 0 };

async function getOrCreateKey(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  // Errors propagate on purpose: medical data is never written without its key.
  const existing = await SecureStore.getItemAsync(KEY_NAME);
  if (existing) return existing;
  const bytes = await Crypto.getRandomBytesAsync(32);
  const key = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  await SecureStore.setItemAsync(KEY_NAME, key, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return key;
}

async function open(): Promise<SQLite.SQLiteDatabase> {
  const key = await getOrCreateKey();
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  try {
    return await prepare(db, key);
  } catch (err) {
    await db.closeAsync().catch(() => undefined);
    throw err;
  }
}

async function prepare(db: SQLite.SQLiteDatabase, key: string | null): Promise<SQLite.SQLiteDatabase> {
  // With the SQLCipher build the key must be the first statement. Plain SQLite ignores unknown pragmas.
  if (key) await db.execAsync(`PRAGMA key = "x'${key}'";`);
  const cipher = await db
    .getFirstAsync<{ cipher_version: string }>('PRAGMA cipher_version;')
    .catch(() => null);
  const encrypted = !!cipher?.cipher_version;
  // Expo Go and web (development only) have no SQLCipher; an installed build must have it.
  if (!encrypted && Platform.OS !== 'web' && !__DEV__) throw new Error('Database encryption is not available');
  if (Platform.OS !== 'web') await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  let version = row?.user_version ?? 0;
  for (let v = version; v < MIGRATIONS.length; v++) {
    // withTransactionAsync is the only transaction helper available on web.
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[v]);
      await db.execAsync(`PRAGMA user_version = ${v + 1};`);
    });
    version = v + 1;
  }
  info = { encrypted, version };
  return db;
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = open().catch(err => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export function getDatabaseInfo(): DatabaseInfo {
  return info;
}

/** Last resort when the database cannot be opened (for example, the key was lost): deletes file and key. */
export async function resetDatabase(): Promise<void> {
  const open = dbPromise;
  dbPromise = null;
  const db = await open?.catch(() => null);
  await db?.closeAsync().catch(() => undefined);
  await SQLite.deleteDatabaseAsync(DB_NAME);
  if (Platform.OS !== 'web') await SecureStore.deleteItemAsync(KEY_NAME);
}

/** Removes every row but keeps the schema and the encryption key. */
export async function clearAllTables(): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const table of DATA_TABLES) await db.execAsync(`DELETE FROM ${table};`);
  });
}

export const nowIso = () => new Date().toISOString();
export const newId = () => Crypto.randomUUID();
