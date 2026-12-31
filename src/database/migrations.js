import {
  CREATE_TABLES_SQL,
  CURRENT_DB_VERSION,
  INITIAL_CATEGORIES,
} from './schema';

/**
 * Runs versioned SQLite migrations inside a transaction.
 */
export async function runMigrations(db) {
  const versionRow = await db.getFirstAsync('PRAGMA user_version;');
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion >= CURRENT_DB_VERSION) {
    return currentVersion;
  }

  await db.withTransactionAsync(async () => {
    if (currentVersion < 1) {
      await db.execAsync(CREATE_TABLES_SQL);

      const now = new Date().toISOString();
      for (const cat of INITIAL_CATEGORIES) {
        await db.runAsync(
          `INSERT OR IGNORE INTO SafetyCategories
            (id, name, description, icon, color, is_default, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
          [cat.id, cat.name, cat.description, cat.icon, cat.color, now, now]
        );
      }
    }

    await db.execAsync(`PRAGMA user_version = ${CURRENT_DB_VERSION};`);
  });

  return CURRENT_DB_VERSION;
}
