import * as Crypto from 'expo-crypto';

/**
 * Generates a random 16-byte hex salt.
 */
export async function generateSalt() {
  const bytes = await Crypto.getRandomBytesAsync(16);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Hashes a password with a salt using SHA-256.
 * Note: For offline-first local authentication, we never store plain-text passwords.
 */
export async function hashPassword(password, salt) {
  const payload = `${salt}:${password}`;
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, payload);
}

/**
 * Verifies a plain-text password against a stored salt and hash.
 */
export async function verifyPassword(password, salt, expectedHash) {
  if (!password || !salt || !expectedHash) return false;
  const computed = await hashPassword(password, salt);
  return computed === expectedHash;
}
