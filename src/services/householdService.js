import { getFirstRow, executeNonQuery } from '../database/db';

export const HOUSEHOLD_TYPES = [
  'Apartment',
  'Independent House',
  'Villa',
  'Duplex',
  'Shared / Hostel',
];

function mapHouseholdRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    address: row.address,
    type: row.type,
    memberCount: row.member_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Saves or updates a household profile in SQLite for a given user.
 */
export async function saveHousehold(userId, householdData) {
  const existing = await getFirstRow(
    'SELECT * FROM Households WHERE owner_id = ?;',
    [userId]
  );
  const now = new Date().toISOString();

  if (existing) {
    await executeNonQuery(
      `UPDATE Households
       SET name = ?, address = ?, type = ?, member_count = ?, updated_at = ?
       WHERE id = ?;`,
      [
        householdData.name.trim(),
        (householdData.address || '').trim(),
        householdData.type,
        Number(householdData.memberCount),
        now,
        existing.id,
      ]
    );
    const updated = await getFirstRow('SELECT * FROM Households WHERE id = ?;', [existing.id]);
    return mapHouseholdRow(updated);
  }

  const id = `hh_${Date.now()}`;
  await executeNonQuery(
    `INSERT INTO Households (id, owner_id, name, address, type, member_count, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      id,
      userId,
      householdData.name.trim(),
      (householdData.address || '').trim(),
      householdData.type,
      Number(householdData.memberCount),
      now,
      now,
    ]
  );

  const created = await getFirstRow('SELECT * FROM Households WHERE id = ?;', [id]);
  return mapHouseholdRow(created);
}

/**
 * Retrieves the household profile from SQLite for a given user.
 */
export async function getHouseholdByUser(userId) {
  if (!userId) return null;
  const row = await getFirstRow(
    'SELECT * FROM Households WHERE owner_id = ?;',
    [userId]
  );
  return mapHouseholdRow(row);
}
