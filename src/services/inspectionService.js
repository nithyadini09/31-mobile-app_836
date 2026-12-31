import { executeQuery, getFirstRow, executeNonQuery } from '../database/db';

const VALID_STATUSES = ['Pending', 'Passed', 'Failed', 'Needs Attention'];

export async function getInspectionsByHousehold(householdId) {
  return executeQuery(
    `SELECT ir.*, sc.name AS category_name
     FROM InspectionRecords ir
     LEFT JOIN SafetyCategories sc ON ir.category_id = sc.id
     WHERE ir.household_id = ?
     ORDER BY ir.inspected_at DESC;`,
    [householdId]
  );
}

export async function getInspectionById(id) {
  return getFirstRow('SELECT * FROM InspectionRecords WHERE id = ?;', [id]);
}

export async function createInspectionRecord({
  householdId,
  checklistItemId = null,
  categoryId,
  inspectorId,
  status = 'Pending',
  notes = '',
}) {
  if (!householdId || !categoryId || !inspectorId) {
    throw new Error('householdId, categoryId, and inspectorId are required.');
  }
  if (!VALID_STATUSES.includes(status)) {
    throw new Error(`Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`);
  }

  const id = `insp_${Date.now()}`;
  const now = new Date().toISOString();

  await executeNonQuery(
    `INSERT INTO InspectionRecords
      (id, household_id, checklist_item_id, category_id, inspector_id, status, notes, inspected_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [id, householdId, checklistItemId, categoryId, inspectorId, status, notes.trim(), now, now, now]
  );

  return getInspectionById(id);
}

export async function updateInspectionRecord(id, updates) {
  const existing = await getInspectionById(id);
  if (!existing) throw new Error('Inspection record not found.');

  const nextStatus = updates.status ?? existing.status;
  if (!VALID_STATUSES.includes(nextStatus)) {
    throw new Error(`Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`);
  }

  const now = new Date().toISOString();
  await executeNonQuery(
    `UPDATE InspectionRecords
     SET status = ?, notes = ?, updated_at = ?
     WHERE id = ?;`,
    [nextStatus, (updates.notes ?? existing.notes).trim(), now, id]
  );

  return getInspectionById(id);
}

export async function deleteInspectionRecord(id) {
  return executeNonQuery('DELETE FROM InspectionRecords WHERE id = ?;', [id]);
}
