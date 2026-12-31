import { executeQuery, getFirstRow, executeNonQuery } from '../database/db';

export const CHILD_CATEGORY_ID = 'cat_child_safety';

export const CHILD_STATUSES = [
  { key: 'Passed', label: 'Safe', color: '#16A36A' },
  { key: 'Failed', label: 'Unsafe', color: '#DC3545' },
  { key: 'Needs Attention', label: 'Needs Attention', color: '#F59E0B' },
  { key: 'Not Inspected', label: 'Not Inspected', color: '#64748B' },
];

export const CHILD_SAFETY_ITEMS = [
  { id: 'child_item_1', title: 'Electrical socket protection', description: 'Use tamper-resistant outlets or safety covers on all reachable sockets.', priority: 'High' },
  { id: 'child_item_2', title: 'Balcony safety', description: 'Verify railings are secure with no climbable furniture nearby.', priority: 'Critical' },
  { id: 'child_item_3', title: 'Window safety', description: 'Install window guards or stops to prevent falls.', priority: 'Critical' },
  { id: 'child_item_4', title: 'Staircase safety', description: 'Use securely mounted safety gates at top and bottom of stairs.', priority: 'High' },
  { id: 'child_item_5', title: 'Sharp object storage', description: 'Store knives, scissors, and tools in locked or high drawers.', priority: 'High' },
  { id: 'child_item_6', title: 'Medicine storage', description: 'Keep all medications in child-resistant containers out of reach.', priority: 'Critical' },
  { id: 'child_item_7', title: 'Chemical and cleaning product storage', description: 'Lock detergents, bleach, and pesticides in high or latched cabinets.', priority: 'Critical' },
  { id: 'child_item_8', title: 'Kitchen safety', description: 'Use stove knob covers and turn pot handles inward.', priority: 'High' },
  { id: 'child_item_9', title: 'Furniture stability', description: 'Anchor tall bookshelves, dressers, and TVs to the wall.', priority: 'High' },
  { id: 'child_item_10', title: 'Falling object hazards', description: 'Remove heavy items from high shelves or unstable surfaces.', priority: 'Medium' },
  { id: 'child_item_11', title: 'Small object and choking hazards', description: 'Keep coins, button batteries, and small parts away from play areas.', priority: 'Critical' },
  { id: 'child_item_12', title: 'General household child safety', description: 'Cover sharp furniture corners and secure blind cords.', priority: 'Medium' },
];

export async function ensureChildChecklistItems() {
  const now = new Date().toISOString();
  for (const item of CHILD_SAFETY_ITEMS) {
    await executeNonQuery(
      `INSERT OR IGNORE INTO ChecklistItems
        (id, category_id, household_id, title, description, frequency_days, priority, created_at, updated_at)
       VALUES (?, ?, NULL, ?, ?, 30, ?, ?, ?);`,
      [item.id, CHILD_CATEGORY_ID, item.title, item.description, item.priority, now, now]
    );
  }
}

export async function getChildSafetyChecklist(householdId) {
  await ensureChildChecklistItems();

  const items = await executeQuery(
    `SELECT * FROM ChecklistItems WHERE category_id = ? ORDER BY rowid ASC;`,
    [CHILD_CATEGORY_ID]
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
    [householdId, CHILD_CATEGORY_ID]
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

export async function saveChildInspection({
  existingRecordId = null,
  householdId,
  checklistItemId,
  inspectorId,
  status,
  notes = '',
  correctiveAction = '',
  inspectedAt,
  nextInspectionAt,
  photoUri = null,
}) {
  if (!householdId || !checklistItemId || !inspectorId) {
    throw new Error('householdId, checklistItemId, and inspectorId are required.');
  }

  const now = new Date().toISOString();
  const inspectionDate = inspectedAt || now;
  const parts = [notes.trim()];
  if (correctiveAction.trim()) parts.push(`Corrective action: ${correctiveAction.trim()}`);
  if (nextInspectionAt) parts.push(`Next inspection: ${nextInspectionAt}`);
  const combinedNotes = parts.filter(Boolean).join('\n');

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
        CHILD_CATEGORY_ID,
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
       VALUES (?, ?, ?, 'Child Safety Evidence', ?, ?);`,
      [photoId, recordId, photoUri, now, now]
    );
  }

  if (nextInspectionAt) {
    const remId = `rem_${checklistItemId}_${householdId}`;
    await executeNonQuery(
      `INSERT OR REPLACE INTO Reminders
        (id, household_id, checklist_item_id, title, due_at, is_completed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?);`,
      [remId, householdId, checklistItemId, 'Child Safety Re-inspection', nextInspectionAt, now, now]
    );
  }

  return getFirstRow('SELECT * FROM InspectionRecords WHERE id = ?;', [recordId]);
}

export async function getChildInspectionHistory(householdId) {
  if (!householdId) return [];
  return executeQuery(
    `SELECT ir.*, ci.title AS item_title
     FROM InspectionRecords ir
     LEFT JOIN ChecklistItems ci ON ir.checklist_item_id = ci.id
     WHERE ir.household_id = ? AND ir.category_id = ?
     ORDER BY ir.inspected_at DESC;`,
    [householdId, CHILD_CATEGORY_ID]
  );
}
