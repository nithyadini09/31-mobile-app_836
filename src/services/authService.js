import { generateSalt, hashPassword, verifyPassword } from '../utils/crypto';
import { setSecureItem, getSecureItem, removeSecureItem } from './storageService';
import { getFirstRow, executeNonQuery } from '../database/db';

const SESSION_KEY = 'homesafe_active_session';

function mapUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Registers a new local user in SQLite (with salted SHA-256 hash) and starts a SecureStore session.
 */
export async function registerUser({ fullName, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await getFirstRow('SELECT id FROM Users WHERE email = ?;', [normalizedEmail]);

  if (existing) {
    throw new Error('An account with this email already exists on this device.');
  }

  const salt = await generateSalt();
  const hash = await hashPassword(password, salt);
  const storedPasswordHash = `${salt}:${hash}`;

  const id = `user_${Date.now()}`;
  const now = new Date().toISOString();

  await executeNonQuery(
    `INSERT INTO Users (id, full_name, email, password_hash, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?);`,
    [id, fullName.trim(), normalizedEmail, storedPasswordHash, now, now]
  );

  await setSecureItem(SESSION_KEY, { userId: id, email: normalizedEmail });
  const row = await getFirstRow('SELECT * FROM Users WHERE id = ?;', [id]);
  return mapUserRow(row);
}

/**
 * Authenticates a local user against SQLite stored salted SHA-256 hash.
 */
export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const row = await getFirstRow('SELECT * FROM Users WHERE email = ?;', [normalizedEmail]);

  if (!row) {
    throw new Error('No local account found for this email.');
  }

  const [salt, expectedHash] = (row.password_hash || '').split(':');
  const isValid = await verifyPassword(password, salt, expectedHash);
  if (!isValid) {
    throw new Error('Incorrect password. Please try again.');
  }

  await setSecureItem(SESSION_KEY, { userId: row.id, email: normalizedEmail });
  return mapUserRow(row);
}

/**
 * Restores the active session from SecureStore and loads the user from SQLite.
 */
export async function restoreSession() {
  const session = await getSecureItem(SESSION_KEY);
  if (!session || !session.userId) return null;

  const row = await getFirstRow('SELECT * FROM Users WHERE id = ?;', [session.userId]);
  return mapUserRow(row);
}

/**
 * Clears the active session from SecureStore.
 */
export async function logoutUser() {
  await removeSecureItem(SESSION_KEY);
}

/**
 * Updates the current user's profile in SQLite.
 */
export async function updateUserProfile(userId, updates) {
  const existing = await getFirstRow('SELECT * FROM Users WHERE id = ?;', [userId]);
  if (!existing) {
    throw new Error('User not found.');
  }

  const now = new Date().toISOString();
  await executeNonQuery(
    `UPDATE Users SET full_name = ?, updated_at = ? WHERE id = ?;`,
    [(updates.fullName ?? existing.full_name).trim(), now, userId]
  );

  const updated = await getFirstRow('SELECT * FROM Users WHERE id = ?;', [userId]);
  return mapUserRow(updated);
}
