import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { executeQuery, withTransaction } from '../database/db';
import { getStorageItem, setStorageItem } from './storageService';

const PREFERENCES_KEY = 'homesafe_user_preferences';

export const DEFAULT_PREFERENCES = {
  notificationsEnabled: true,
  remindersEnabled: true,
  inspectionFrequencyDays: 30,
  themePreference: 'Light',
};

export async function getPreferences() {
  const saved = await getStorageItem(PREFERENCES_KEY);
  return { ...DEFAULT_PREFERENCES, ...(saved || {}) };
}

export async function savePreferences(updates) {
  const current = await getPreferences();
  const next = { ...current, ...updates };
  await setStorageItem(PREFERENCES_KEY, next);
  return next;
}

/**
 * Exports household data, members, inspections, reminders, contacts, and score history.
 * Never exports password_hash or sensitive credentials.
 */
export async function exportHouseholdBackup(householdId) {
  if (!householdId) throw new Error('Household is required for export.');

  const [
    households,
    members,
    inspections,
    reminders,
    contacts,
    scoreHistory,
  ] = await Promise.all([
    executeQuery('SELECT id, owner_id, name, address, type, member_count, created_at FROM Households WHERE id = ?;', [householdId]),
    executeQuery('SELECT * FROM HouseholdMembers WHERE household_id = ?;', [householdId]),
    executeQuery('SELECT * FROM InspectionRecords WHERE household_id = ?;', [householdId]),
    executeQuery('SELECT * FROM Reminders WHERE household_id = ?;', [householdId]),
    executeQuery('SELECT * FROM EmergencyContacts WHERE household_id = ?;', [householdId]),
    executeQuery('SELECT * FROM SafetyScoreHistory WHERE household_id = ?;', [householdId]),
  ]);

  const payload = {
    app: 'HomeSafe Checklist',
    version: 1,
    exportedAt: new Date().toISOString(),
    household: households[0] || null,
    members,
    inspections,
    reminders,
    contacts,
    scoreHistory,
  };

  const dateStr = new Date().toISOString().slice(0, 10);
  const fileUri = `${FileSystem.documentDirectory}HomeSafe_Backup_${dateStr}.json`;
  await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(payload, null, 2));

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'application/json',
      dialogTitle: 'Export HomeSafe Backup',
    });
  }

  return { fileUri, payload };
}

export function validateBackupPayload(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid backup file: not a JSON object.');
  }
  if (data.app !== 'HomeSafe Checklist' || typeof data.version !== 'number') {
    throw new Error('Invalid backup file: unrecognized HomeSafe format.');
  }
  if (!Array.isArray(data.inspections) || !Array.isArray(data.members)) {
    throw new Error('Invalid backup file: missing required data arrays.');
  }
  return true;
}

export async function pickAndRestoreBackup(householdId) {
  if (!householdId) throw new Error('Household is required for restore.');

  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/json',
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets?.length) {
    return { restored: false };
  }

  const content = await FileSystem.readAsStringAsync(result.assets[0].uri);
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('Corrupt backup file: unable to parse JSON.');
  }

  validateBackupPayload(parsed);

  await withTransaction(async (db) => {
    const now = new Date().toISOString();
    for (const m of parsed.members) {
      await db.runAsync(
        `INSERT OR REPLACE INTO HouseholdMembers (id, household_id, name, role, age_group, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [m.id, householdId, m.name, m.role || 'Member', m.age_group || '', m.created_at || now, now]
      );
    }
    for (const r of parsed.inspections) {
      await db.runAsync(
        `INSERT OR REPLACE INTO InspectionRecords
          (id, household_id, checklist_item_id, category_id, inspector_id, status, notes, inspected_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          r.id,
          householdId,
          r.checklist_item_id || null,
          r.category_id,
          r.inspector_id,
          r.status,
          r.notes || '',
          r.inspected_at || now,
          r.created_at || now,
          now,
        ]
      );
    }
  });

  return {
    restored: true,
    membersCount: parsed.members.length,
    inspectionsCount: parsed.inspections.length,
  };
}
