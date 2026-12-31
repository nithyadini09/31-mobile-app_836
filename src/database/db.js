import * as SQLite from 'expo-sqlite';
import { DATABASE_NAME } from './schema';
import { runMigrations } from './migrations';

let dbInstance = null;
let initPromise = null;

/**
 * Initializes and returns the singleton SQLite database instance.
 */
export async function getDatabase() {
  if (dbInstance) return dbInstance;

  if (!initPromise) {
    initPromise = (async () => {
      try {
        const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
        await db.execAsync('PRAGMA foreign_keys = ON;');
        await runMigrations(db);
        dbInstance = db;
        return db;
      } catch (error) {
        initPromise = null;
        throw new Error(`Database initialization failed: ${error.message}`);
      }
    })();
  }

  return initPromise;
}

/**
 * Executes a callback inside an atomic SQLite transaction.
 */
export async function withTransaction(callback) {
  const db = await getDatabase();
  return db.withTransactionAsync(async () => callback(db));
}

export async function executeQuery(sql, params = []) {
  const db = await getDatabase();
  return db.getAllAsync(sql, params);
}

export async function getFirstRow(sql, params = []) {
  const db = await getDatabase();
  return db.getFirstAsync(sql, params);
}

export async function executeNonQuery(sql, params = []) {
  const db = await getDatabase();
  return db.runAsync(sql, params);
}

export function resetDatabaseInstance() {
  dbInstance = null;
  initPromise = null;
}
