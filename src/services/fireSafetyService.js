import { executeQuery, getFirstRow, executeNonQuery } from '../database/db';

export const FIRE_CATEGORY_ID = 'cat_fire_safety';

export const FIRE_STATUSES = [
  { key: 'Passed', label: 'Safe', color: '#16A36A' },
  { key: 'Failed', label: 'Unsafe', color: '#DC3545' },
  { key: 'Needs Attention', label: 'Needs Attention', color: '#F59E0B' },
  { key: 'Not Inspected', label: 'Not Inspected', color: '#64748B' },
];

export const FIRE_SAFETY_ITEMS = [
  { id: 'fire_item_1', title: 'Fire extinguisher availability', description: 'Verify an ABC-rated extinguisher is accessible in key areas.', priority: 'High' },
  { id: 'fire_item_2', title: 'Fire extinguisher expiry date', description: 'Check manufacturer expiry or hydrostatic test date.', priority: 'High' },
  { id: 'fire_item_3', title: 'Extinguisher inspection status', description: 'Confirm annual service tag and tamper seal are intact.', priority: 'Medium' },
  { id: 'fire_item_4', title: 'Pressure indicator condition', description: 'Ensure pressure gauge needle is in the green zone.', priority: 'High' },
  { id: 'fire_item_5', title: 'Smoke detector availability', description: 'Verify smoke detectors are installed near bedrooms and kitchen.', priority: 'Critical' },
  { id: 'fire_item_6', title: 'Smoke detector functionality', description: 'Press test button to confirm audible alarm works.', priority: 'Critical' },
  { id: 'fire_item_7', title: 'Fire blanket availability', description: 'Check kitchen fire blanket is mounted and easy to reach.', priority: 'Medium' },
  { id: 'fire_item_8', title: 'Emergency exit accessibility', description: 'Ensure doors and windows used as exits open freely.', priority: 'Critical' },
  { id: 'fire_item_9', title: 'Escape route condition', description: 'Keep hallways and stairways clear of clutter or obstacles.', priority: 'High' },
  { id: 'fire_item_10', title: 'Household evacuation plan', description: 'Establish a meeting point outside the home.', priority: 'High' },
  { id: 'fire_item_11', title: 'Emergency exit awareness', description: 'Ensure all household members know two ways out.', priority: 'Medium' },
  { id: 'fire_item_12', title: 'General fire prevention', description: 'Keep candles, matches, and flammables away from heat sources.', priority: 'Medium' },
];

export async function ensureFireChecklistItems() {
  const now = new Date().toISOString();
  for (const item of FIRE_SAFETY_ITEMS) {
    await executeNonQuery(
      `INSERT OR IGNORE INTO ChecklistItems
        (id, category_id, household_id, title, description, frequency_days, priority, created_at, updated_at)
       VALUES (?, ?, NULL, ?, ?, 30, ?, ?, ?);`,
      [item.id, FIRE_CATEGORY_ID, item.title, item.description, item.priority, now, now]
    );
  }
}

export async function getFireSafetyChecklist(householdId) {
  await ensureFireChecklistItems();

  const items = await executeQuery(
    `SELECT * FROM ChecklistItems WHERE category_id = ? ORDER BY rowid ASC;`,
    [FIRE_CATEGORY_ID]
  );

  if (!householdId) {
    return {
      items: items.map((item) => ({ ...item, latestInspection: null, isOverdue: false })),
      completionPercent: 0,
      safeCount: 0,
      unresolvedHazards: [],
    };
  }

  const [records, reminders] = await Promise.all([
    executeQuery(
      `SELECT * FROM InspectionRecords
       WHERE household_id = ? AND category_id = ?
       ORDER BY inspected_at DESC;`,
      [householdId, FIRE_CATEGORY_ID]
    ),
    executeQuery(
      `SELECT * FROM Reminders WHERE household_id = ? AND is_completed = 0;`,
      [householdId]
    ),
  ]);

  const latestByItem = {};
  for (const rec of records) {
    if (rec.checklist_item_id && !latestByItem[rec.checklist_item_id]) {
      latestByItem[rec.checklist_item_id] = rec;
    }
  }

  const nowMs = Date.now();
  const overdueByItem = {};
  for (const rem of reminders) {
    if (rem.checklist_item_id && new Date(rem.due_at).getTime() < nowMs) {
      overdueByItem[rem.checklist_item_id] = true;
    }
  }

  const enriched = items.map((item) => ({
    ...item,
    latestInspection: latestByItem[item.id] || null,
    isOverdue: Boolean(overdueByItem[item.id]),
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

export async function saveFireInspection({
  existingRecordId = null,
  householdId,
  checklistItemId,
  inspectorId,
  status,
  notes = '',
  inspectedAt,
  expiryDate,
  nextDueAt,
  photoUri = null,
}) {
  if (!householdId || !checklistItemId || !inspectorId) {
    throw new Error('householdId, checklistItemId, and inspectorId are required.');
  }

  const now = new Date().toISOString();
  const inspectionDate = inspectedAt || now;
  const extraParts = [];
  if (expiryDate) extraParts.push(`Expiry: ${expiryDate}`);
  if (nextDueAt) extraParts.push(`Next due: ${nextDueAt}`);
  const combinedNotes = [notes.trim(), ...extraParts].filter(Boolean).join('\n');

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
        FIRE_CATEGORY_ID,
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
       VALUES (?, ?, ?, 'Fire Safety Evidence', ?, ?);`,
      [photoId, recordId, photoUri, now, now]
    );
  }

  const dueTarget = nextDueAt || expiryDate;
  if (dueTarget) {
    const remId = `rem_${checklistItemId}_${householdId}`;
    await executeNonQuery(
      `INSERT OR REPLACE INTO Reminders
        (id, household_id, checklist_item_id, title, due_at, is_completed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?);`,
      [remId, householdId, checklistItemId, 'Fire Safety Due / Expiry', dueTarget, now, now]
    );
  }

  return getFirstRow('SELECT * FROM InspectionRecords WHERE id = ?;', [recordId]);
}

export async function getFireInspectionHistory(householdId) {
  if (!householdId) return [];
  return executeQuery(
    `SELECT ir.*, ci.title AS item_title
     FROM InspectionRecords ir
     LEFT JOIN ChecklistItems ci ON ir.checklist_item_id = ci.id
     WHERE ir.household_id = ? AND ir.category_id = ?
     ORDER BY ir.inspected_at DESC;`,
    [householdId, FIRE_CATEGORY_ID]
  );
}
