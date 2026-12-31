import { executeQuery, getFirstRow, executeNonQuery } from '../database/db';
import { validateRequired } from '../utils/validation';

export const MEMBER_ROLES = ['Owner', 'Admin', 'Member', 'Guest'];

export async function getHouseholdMembers(householdId) {
  if (!householdId) return [];
  return executeQuery(
    `SELECT * FROM HouseholdMembers WHERE household_id = ? ORDER BY created_at ASC;`,
    [householdId]
  );
}

export async function addHouseholdMember({
  householdId,
  name,
  role = 'Member',
  contact = '',
}) {
  if (!householdId) throw new Error('Household is required.');
  const nameErr = validateRequired(name, 'Member name');
  if (nameErr) throw new Error(nameErr);

  const id = `mem_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const now = new Date().toISOString();

  await executeNonQuery(
    `INSERT INTO HouseholdMembers (id, household_id, name, role, age_group, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?);`,
    [id, householdId, name.trim(), role, contact.trim() || 'Adult', now, now]
  );

  return getFirstRow('SELECT * FROM HouseholdMembers WHERE id = ?;', [id]);
}

export async function updateHouseholdMember(id, { name, role, contact }) {
  const existing = await getFirstRow('SELECT * FROM HouseholdMembers WHERE id = ?;', [id]);
  if (!existing) throw new Error('Member not found.');

  const nextName = (name ?? existing.name).trim();
  const nameErr = validateRequired(nextName, 'Member name');
  if (nameErr) throw new Error(nameErr);

  const now = new Date().toISOString();
  await executeNonQuery(
    `UPDATE HouseholdMembers
     SET name = ?, role = ?, age_group = ?, updated_at = ?
     WHERE id = ?;`,
    [nextName, role ?? existing.role, (contact ?? existing.age_group).trim(), now, id]
  );

  return getFirstRow('SELECT * FROM HouseholdMembers WHERE id = ?;', [id]);
}

export async function deleteHouseholdMember(id) {
  return executeNonQuery('DELETE FROM HouseholdMembers WHERE id = ?;', [id]);
}
