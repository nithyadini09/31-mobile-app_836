import { executeQuery, getFirstRow, executeNonQuery } from '../database/db';

export const ELECTRICAL_CATEGORY_ID = 'cat_electrical_safety';

export const ELECTRICAL_STATUSES = [
  { key: 'Passed', label: 'Safe', color: '#16A36A' },
  { key: 'Failed', label: 'Unsafe', color: '#DC3545' },
  { key: 'Needs Attention', label: 'Needs Attention', color: '#F59E0B' },
  { key: 'Not Inspected', label: 'Not Inspected', color: '#64748B' },
];

export const ELECTRICAL_SAFETY_ITEMS = [
  { id: 'elec_item_1', title: 'Visible electrical wiring condition', description: 'Check surface wiring for wear or loose mounting without touching live wires.', priority: 'High' },
  { id: 'elec_item_2', title: 'Exposed or damaged wires', description: 'Look for frayed insulation or exposed conductors. Do not touch.', priority: 'Critical' },
  { id: 'elec_item_3', title: 'Electrical sockets', description: 'Verify sockets are firmly mounted without cracks or scorch marks.', priority: 'High' },
  { id: 'elec_item_4', title: 'Switchboards', description: 'Check switchboards for loose switches, sparks, or heat.', priority: 'High' },
  { id: 'elec_item_5', title: 'Circuit breakers', description: 'Ensure MCB/RCCB labels are clear and no frequent tripping occurs.', priority: 'High' },
  { id: 'elec_item_6', title: 'Overloaded extension boards', description: 'Avoid daisy-chaining or plugging high-wattage appliances into extensions.', priority: 'Medium' },
  { id: 'elec_item_7', title: 'Power cords', description: 'Check appliance cords for pinching, kinks, or damaged plugs.', priority: 'Medium' },
  { id: 'elec_item_8', title: 'Electrical appliances', description: 'Verify appliances operate normally without unusual hums or shocks.', priority: 'Medium' },
  { id: 'elec_item_9', title: 'Signs of overheating', description: 'Note any burning smell, discolored outlets, or warm faceplates.', priority: 'Critical' },
  { id: 'elec_item_10', title: 'General electrical safety', description: 'Keep water away from outlets and use child-safe covers where needed.', priority: 'Medium' },
];

export async function ensureElectricalChecklistItems() {
  const now = new Date().toISOString();
  for (const item of ELECTRICAL_SAFETY_ITEMS) {
    await executeNonQuery(
      `INSERT OR IGNORE INTO ChecklistItems
        (id, category_id, household_id, title, description, frequency_days, priority, created_at, updated_at)
       VALUES (?, ?, NULL, ?, ?, 30, ?, ?, ?);`,
      [item.id, ELECTRICAL_CATEGORY_ID, item.title, item.description, item.priority, now, now]
    );
  }
}

export async function getElectricalSafetyChecklist(householdId) {
  await ensureElectricalChecklistItems();

  const items = await executeQuery(
    `SELECT * FROM ChecklistItems WHERE category_id = ? ORDER BY rowid ASC;`,
    [ELECTRICAL_CATEGORY_ID]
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
    [householdId, ELECTRICAL_CATEGORY_ID]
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

export async function saveElectricalInspection({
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
        ELECTRICAL_CATEGORY_ID,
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
       VALUES (?, ?, ?, 'Electrical Safety Evidence', ?, ?);`,
      [photoId, recordId, photoUri, now, now]
    );
  }

  if (nextInspectionAt) {
    const remId = `rem_${checklistItemId}_${householdId}`;
    await executeNonQuery(
      `INSERT OR REPLACE INTO Reminders
        (id, household_id, checklist_item_id, title, due_at, is_completed, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?);`,
      [remId, householdId, checklistItemId, 'Electrical Safety Re-inspection', nextInspectionAt, now, now]
    );
  }

  return getFirstRow('SELECT * FROM InspectionRecords WHERE id = ?;', [recordId]);
}

export async function getElectricalInspectionHistory(householdId) {
  if (!householdId) return [];
  return executeQuery(
    `SELECT ir.*, ci.title AS item_title
     FROM InspectionRecords ir
     LEFT JOIN ChecklistItems ci ON ir.checklist_item_id = ci.id
     WHERE ir.household_id = ? AND ir.category_id = ?
     ORDER BY ir.inspected_at DESC;`,
    [householdId, ELECTRICAL_CATEGORY_ID]
  );
}
