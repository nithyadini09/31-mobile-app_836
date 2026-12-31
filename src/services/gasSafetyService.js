import { executeQuery, getFirstRow, executeNonQuery } from '../database/db';

export const GAS_CATEGORY_ID = 'cat_gas_safety';

export const INSPECTION_STATUSES = [
  { key: 'Passed', label: 'Pass / Safe', color: '#16A36A' },
  { key: 'Failed', label: 'Fail / Unsafe', color: '#DC3545' },
  { key: 'Needs Attention', label: 'Needs Attention', color: '#F59E0B' },
  { key: 'Not Inspected', label: 'Not Inspected', color: '#64748B' },
];

export const GAS_SAFETY_ITEMS = [
  { id: 'gas_item_1', title: 'LPG cylinder condition', description: 'Check for rust, dents, or valve damage.', priority: 'High' },
  { id: 'gas_item_2', title: 'Gas hose condition', description: 'Inspect flexible hose for cracks, brittleness, or loose clamps.', priority: 'High' },
  { id: 'gas_item_3', title: 'Regulator condition', description: 'Ensure regulator fits securely without wobble.', priority: 'High' },
  { id: 'gas_item_4', title: 'Stove and burner condition', description: 'Verify burners ignite cleanly with a steady blue flame.', priority: 'Medium' },
  { id: 'gas_item_5', title: 'Visible signs of gas leakage', description: 'Note any hissing sound or odor. Never investigate a suspected leak yourself.', priority: 'Critical' },
  { id: 'gas_item_6', title: 'Kitchen ventilation', description: 'Ensure windows, exhaust fan, or vents are unobstructed.', priority: 'High' },
  { id: 'gas_item_7', title: 'Cylinder positioning', description: 'Cylinder must stand upright on a flat surface away from heat sources.', priority: 'High' },
  { id: 'gas_item_8', title: 'Hose expiry / replacement date', description: 'Verify hose is within its manufacturer replacement window.', priority: 'Medium' },
  { id: 'gas_item_9', title: 'Regulator condition and service history', description: 'Confirm regulator age and periodic service records.', priority: 'Medium' },
  { id: 'gas_item_10', title: 'General gas safety practices', description: 'Turn off cylinder valve at night and keep flammables away.', priority: 'Medium' },
];

/**
 * Ensures the 10 Gas Safety checklist items exist in SQLite.
 */
export async function ensureGasChecklistItems() {
  const now = new Date().toISOString();
  for (const item of GAS_SAFETY_ITEMS) {
    await executeNonQuery(
      `INSERT OR IGNORE INTO ChecklistItems
        (id, category_id, household_id, title, description, frequency_days, priority, created_at, updated_at)
       VALUES (?, ?, NULL, ?, ?, 30, ?, ?, ?);`,
      [item.id, GAS_CATEGORY_ID, item.title, item.description, item.priority, now, now]
    );
  }
}

/**
 * Loads Gas Safety checklist items paired with their latest inspection record for a household.
 */
export async function getGasSafetyChecklist(householdId) {
  await ensureGasChecklistItems();

  const items = await executeQuery(
    `SELECT * FROM ChecklistItems WHERE category_id = ? ORDER BY rowid ASC;`,
    [GAS_CATEGORY_ID]
  );

  if (!householdId) {
    return {
      items: items.map((item) => ({ ...item, latestInspection: null })),
      completionPercent: 0,
      safeCount: 0,
      unresolvedHazards: [],
    };
  }

  const records = await executeQuery(
    `SELECT * FROM InspectionRecords
     WHERE household_id = ? AND category_id = ?
     ORDER BY inspected_at DESC;`,
    [householdId, GAS_CATEGORY_ID]
  );

  const latestByItem = {};
  for (const rec of records) {
    if (rec.checklist_item_id && !latestByItem[rec.checklist_item_id]) {
      latestByItem[rec.checklist_item_id] = rec;
    }
  }

  const enriched = items.map((item) => ({
    ...item,
    latestInspection: latestByItem[item.id] || null,
  }));

  const inspectedCount = enriched.filter(
    (i) => i.latestInspection && i.latestInspection.status !== 'Not Inspected'
  ).length;
  const safeCount = enriched.filter(
    (i) => i.latestInspection && i.latestInspection.status === 'Passed'
  ).length;
  const unresolvedHazards = enriched.filter(
    (i) =>
      i.latestInspection &&
      (i.latestInspection.status === 'Failed' ||
        i.latestInspection.status === 'Needs Attention')
  );

  const completionPercent =
    enriched.length > 0 ? Math.round((inspectedCount / enriched.length) * 100) : 0;

  return {
    items: enriched,
    completionPercent,
    safeCount,
    unresolvedHazards,
  };
}

/**
 * Saves or updates an inspection record for a Gas Safety checklist item.
 */
export async function saveGasInspection({
  existingRecordId = null,
  householdId,
  checklistItemId,
  inspectorId,
  status,
  notes = '',
  inspectedAt,
  nextInspectionAt,
  photoUri = null,
}) {
  if (!householdId || !checklistItemId || !inspectorId) {
    throw new Error('householdId, checklistItemId, and inspectorId are required.');
  }

  const now = new Date().toISOString();
  const inspectionDate = inspectedAt || now;
  const combinedNotes = nextInspectionAt
    ? `${notes.trim()}${notes.trim() ? '\n' : ''}Next inspection: ${nextInspectionAt}`
    : notes.trim();

  let recordId = existingRecordId;

  if (existingRecordId) {
    await executeNonQuery(
      `UPDATE InspectionRecords
       SET status = ?, notes = ?, inspected_at = ?, updated_at = ?
       WHERE id = ?;`,
      [status, combinedNotes, inspectionDate, now, existingRecordId]
    );
  } else {
    recordId = `insp_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    await executeNonQuery(
      `INSERT INTO InspectionRecords
        (id, household_id, checklist_item_id, category_id, inspector_id, status, notes, inspected_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        recordId,
        householdId,
        checklistItemId,
        GAS_CATEGORY_ID,
        inspectorId,
        status,
        combinedNotes,
        inspectionDate,
        now,
        now,
      ]
    );
  }

  if (photoUri) {
    const photoId = `photo_${Date.now()}`;
    await executeNonQuery(
      `INSERT INTO PhotoEvidence (id, inspection_id, file_uri, caption, created_at, updated_at)
       VALUES (?, ?, ?, 'Gas Safety Evidence', ?, ?);`,
      [photoId, recordId, photoUri, now, now]
    );
  }

  if (nextInspectionAt) {
    const remId = `rem_${checklistItemId}_${householdId}`;
    await executeNonQuery(
      `INSERT OR REPLACE INTO Reminders
        (id, household_id, checklist_item_id, title, due_at, is_completed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?);`,
      [remId, householdId, checklistItemId, 'Gas Safety Re-inspection', nextInspectionAt, now, now]
    );
  }

  return getFirstRow('SELECT * FROM InspectionRecords WHERE id = ?;', [recordId]);
}

/**
 * Returns full Gas Safety inspection history for a household.
 */
export async function getGasInspectionHistory(householdId) {
  if (!householdId) return [];
  return executeQuery(
    `SELECT ir.*, ci.title AS item_title
     FROM InspectionRecords ir
     LEFT JOIN ChecklistItems ci ON ir.checklist_item_id = ci.id
     WHERE ir.household_id = ? AND ir.category_id = ?
     ORDER BY ir.inspected_at DESC;`,
    [householdId, GAS_CATEGORY_ID]
  );
}
