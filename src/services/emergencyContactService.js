import { Linking } from 'react-native';
import { executeQuery, getFirstRow, executeNonQuery } from '../database/db';
import { validateRequired } from '../utils/validation';

export const DEFAULT_INDIAN_EMERGENCY_NUMBERS = [
  { id: 'in_112', name: 'National Emergency Number', phone: '112', category: 'India Default', icon: 'call' },
  { id: 'in_101', name: 'Fire Services', phone: '101', category: 'India Default', icon: 'flame' },
  { id: 'in_108', name: 'Ambulance', phone: '108', category: 'India Default', icon: 'medkit' },
];

export const CONTACT_CATEGORIES = [
  'Family',
  'Neighbour',
  'Doctor',
  'Hospital',
  'Gas Supplier',
  'Electrician',
  'Other',
];

export function validatePhoneNumber(phone) {
  const cleaned = (phone || '').replace(/[\s\-()]/g, '');
  if (!cleaned) return 'Phone number is required.';
  if (!/^\+?\d{3,15}$/.test(cleaned)) {
    return 'Please enter a valid phone number (3–15 digits).';
  }
  return null;
}

/**
 * Opens the device phone dialer via Linking without placing a call automatically.
 */
export async function openPhoneDialer(phone) {
  const err = validatePhoneNumber(phone);
  if (err) throw new Error(err);

  const cleaned = phone.replace(/[\s\-()]/g, '');
  const url = `tel:${cleaned}`;
  const supported = await Linking.canOpenURL(url);
  if (!supported) {
    throw new Error('Phone dialer is not supported on this device.');
  }
  await Linking.openURL(url);
}

export async function getEmergencyContacts(householdId) {
  if (!householdId) return [];
  return executeQuery(
    `SELECT * FROM EmergencyContacts
     WHERE household_id = ?
     ORDER BY is_primary DESC, name ASC;`,
    [householdId]
  );
}

export async function createEmergencyContact({
  householdId,
  name,
  category = 'Family',
  phone,
  notes = '',
  isFavourite = false,
}) {
  const nameErr = validateRequired(name, 'Contact name');
  if (nameErr) throw new Error(nameErr);
  const phoneErr = validatePhoneNumber(phone);
  if (phoneErr) throw new Error(phoneErr);

  const id = `ec_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const now = new Date().toISOString();
  const relationPayload = notes.trim() ? `${category} | ${notes.trim()}` : category;

  await executeNonQuery(
    `INSERT INTO EmergencyContacts (id, household_id, name, relation, phone, is_primary, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
    [id, householdId, name.trim(), relationPayload, phone.trim(), isFavourite ? 1 : 0, now, now]
  );

  return getFirstRow('SELECT * FROM EmergencyContacts WHERE id = ?;', [id]);
}

export async function updateEmergencyContact(id, updates) {
  const existing = await getFirstRow('SELECT * FROM EmergencyContacts WHERE id = ?;', [id]);
  if (!existing) throw new Error('Contact not found.');

  const name = (updates.name ?? existing.name).trim();
  const phone = (updates.phone ?? existing.phone).trim();
  const nameErr = validateRequired(name, 'Contact name');
  if (nameErr) throw new Error(nameErr);
  const phoneErr = validatePhoneNumber(phone);
  if (phoneErr) throw new Error(phoneErr);

  const category = updates.category ?? 'Other';
  const notes = (updates.notes ?? '').trim();
  const relationPayload = notes ? `${category} | ${notes}` : category;
  const isPrimary =
    typeof updates.isFavourite === 'boolean' ? (updates.isFavourite ? 1 : 0) : existing.is_primary;
  const now = new Date().toISOString();

  await executeNonQuery(
    `UPDATE EmergencyContacts
     SET name = ?, relation = ?, phone = ?, is_primary = ?, updated_at = ?
     WHERE id = ?;`,
    [name, relationPayload, phone, isPrimary, now, id]
  );

  return getFirstRow('SELECT * FROM EmergencyContacts WHERE id = ?;', [id]);
}

export async function toggleFavouriteContact(id, currentIsPrimary) {
  const now = new Date().toISOString();
  await executeNonQuery(
    `UPDATE EmergencyContacts SET is_primary = ?, updated_at = ? WHERE id = ?;`,
    [currentIsPrimary ? 0 : 1, now, id]
  );
  return getFirstRow('SELECT * FROM EmergencyContacts WHERE id = ?;', [id]);
}

export async function deleteEmergencyContact(id) {
  return executeNonQuery('DELETE FROM EmergencyContacts WHERE id = ?;', [id]);
}
