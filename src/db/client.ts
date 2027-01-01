// Encrypted on-device database (docs/database.md §5, security.md §3.1).
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { getRandomBytes } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import { backupDatabaseSync, deleteDatabaseSync, openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { uuidv7 } from '@/lib/uuidv7';
import journal from './migrations/meta/_journal.json';
import { migrationState } from './migrationState';
import * as schema from './schema';

const DB_NAME = 'almari.db';
const BACKUP_NAME = 'almari.backup.db';
const KEY_NAME = 'db_key_v1';
// THIS_DEVICE_ONLY keeps the key out of backups; AFTER_FIRST_UNLOCK lets background scans write.
const KEY_OPTS = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

function databaseKey(): string {
  let key = SecureStore.getItem(KEY_NAME, KEY_OPTS);
  if (key === null) {
    key = toHex(getRandomBytes(32));
    SecureStore.setItem(KEY_NAME, key, KEY_OPTS);
  }
  // Validated before it goes into the PRAGMA string below.
  if (!/^[0-9a-f]{64}$/.test(key)) throw new Error('Database key is malformed');
  return key;
}

function open(name: string) {
  const sqlite = openDatabaseSync(name);
  // Key must be the first statement. Raw 256-bit key: skips the passphrase KDF a random key does not need.
  sqlite.execSync(`PRAGMA key = "x'${databaseKey()}'"`);
  // Without SQLCipher, PRAGMA key is silently ignored: refuse to run rather than store data in plain text.
  if (!sqlite.getFirstSync('PRAGMA cipher_version')) {
    sqlite.closeSync();
    throw new Error('SQLCipher is not available. Use a development build (npx expo run:android), not Expo Go.');
  }
  // First read fails with "file is not a database" if the key is wrong.
  sqlite.getFirstSync('SELECT count(*) FROM sqlite_master');
  sqlite.execSync('PRAGMA foreign_keys = ON');
  return sqlite;
}

function lastMigration(sqlite: SQLiteDatabase): number | null {
  const migrated = sqlite.getFirstSync("SELECT 1 FROM sqlite_master WHERE name = '__drizzle_migrations'");
  if (!migrated) return null;
  return sqlite.getFirstSync<{ at: number | null }>('SELECT max(created_at) AS at FROM __drizzle_migrations')?.at ?? null;
}

function deleteBackup() {
  try {
    deleteDatabaseSync(BACKUP_NAME);
  } catch {
    // Throws when there is no backup, which is the usual case.
  }
}

// The backup stays until a launch with nothing left to migrate.
function prepareMigration(sqlite: SQLiteDatabase) {
  const state = migrationState(lastMigration(sqlite), journal);
  if (state === 'new') return;
  deleteBackup();
  if (state === 'current') return;
  const backup = open(BACKUP_NAME); // same key, so the copy is encrypted too
  try {
    backupDatabaseSync({
      sourceDatabase: sqlite,
      sourceDatabaseName: 'main',
      destDatabase: backup,
      destDatabaseName: 'main',
    });
  } finally {
    backup.closeSync();
  }
}

function connect() {
  const sqlite = open(DB_NAME);
  prepareMigration(sqlite);
  return drizzle(sqlite, { schema });
}

let db: ReturnType<typeof connect> | undefined;

// Opened on first call, not on import, so the root layout can catch a failure and show it.
export const getDb = () => (db ??= connect());

const dbFiles = () => [BACKUP_NAME, DB_NAME].map((name) => new File(Paths.document, 'SQLite', name));

export const databaseSize = () => dbFiles().reduce((sum, file) => sum + file.size, 0);

// Reload the app afterwards: the next open makes a new key and an empty database.
// The key goes last. Without it, a leftover database file could never be opened again.
export async function deleteDatabase() {
  db?.$client.closeSync();
  db = undefined;
  for (const file of dbFiles()) if (file.exists) deleteDatabaseSync(file.name);
  await SecureStore.deleteItemAsync(KEY_NAME, KEY_OPTS);
}

export const newId = () => uuidv7(Date.now(), getRandomBytes(10));
