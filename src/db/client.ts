// Encrypted on-device database (docs/database.md §5, security.md §3.1).
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { getRandomBytes } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { openDatabaseSync } from 'expo-sqlite';
import { uuidv7 } from '@/lib/uuidv7';
import * as schema from './schema';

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

function open() {
  const sqlite = openDatabaseSync('almari.db');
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

const connect = () => drizzle(open(), { schema });
let db: ReturnType<typeof connect> | undefined;

// Opened on first call, not on import, so the root layout can catch a failure and show it.
export const getDb = () => (db ??= connect());

export const newId = () => uuidv7(Date.now(), getRandomBytes(10));
export const nowIso = () => new Date().toISOString();
