import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { executeQuery, executeNonQuery } from '../database/db';

const EVIDENCE_DIR = `${FileSystem.documentDirectory}evidence/`;

async function ensureEvidenceDir() {
  const info = await FileSystem.getInfoAsync(EVIDENCE_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(EVIDENCE_DIR, { intermediates: true });
  }
}

/**
 * Copies a temporary image URI into persistent application document storage.
 * Avoids duplicate copies if the URI is already inside EVIDENCE_DIR.
 */
export async function persistPhotoFile(sourceUri) {
  if (!sourceUri) throw new Error('Source image URI is required.');
  if (sourceUri.startsWith(EVIDENCE_DIR)) {
    return sourceUri;
  }

  await ensureEvidenceDir();
  const ext = sourceUri.split('.').pop()?.split('?')[0] || 'jpg';
  const filename = `evidence_${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`;
  const destUri = `${EVIDENCE_DIR}${filename}`;

  await FileSystem.copyAsync({ from: sourceUri, to: destUri });
  return destUri;
}

export async function capturePhotoFromCamera() {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Camera permission was denied. Please enable it in device settings.');
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.8,
    allowsEditing: true,
  });

  if (result.canceled || !result.assets?.length) return null;
  return persistPhotoFile(result.assets[0].uri);
}

export async function pickPhotosFromGallery(allowsMultiple = true) {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Gallery permission was denied. Please enable it in device settings.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
    allowsMultipleSelection: allowsMultiple,
  });

  if (result.canceled || !result.assets?.length) return [];

  const persisted = [];
  for (const asset of result.assets) {
    const uri = await persistPhotoFile(asset.uri);
    persisted.push(uri);
  }
  return persisted;
}

export async function savePhotoEvidence(inspectionId, fileUri, caption = 'Inspection Evidence') {
  if (!inspectionId || !fileUri) {
    throw new Error('inspectionId and fileUri are required.');
  }

  const persistentUri = await persistPhotoFile(fileUri);
  const id = `photo_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const now = new Date().toISOString();

  await executeNonQuery(
    `INSERT INTO PhotoEvidence (id, inspection_id, file_uri, caption, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?);`,
    [id, inspectionId, persistentUri, caption, now, now]
  );

  return { id, inspection_id: inspectionId, file_uri: persistentUri, caption, created_at: now };
}

export async function getPhotosByInspection(inspectionId) {
  if (!inspectionId) return [];
  const rows = await executeQuery(
    `SELECT * FROM PhotoEvidence WHERE inspection_id = ? ORDER BY created_at DESC;`,
    [inspectionId]
  );

  const verified = [];
  for (const row of rows) {
    try {
      const info = await FileSystem.getInfoAsync(row.file_uri);
      verified.push({ ...row, exists: info.exists });
    } catch {
      verified.push({ ...row, exists: false });
    }
  }
  return verified;
}

export async function replacePhotoEvidence(photoId, newSourceUri) {
  const persistentUri = await persistPhotoFile(newSourceUri);
  const now = new Date().toISOString();

  await executeNonQuery(
    `UPDATE PhotoEvidence SET file_uri = ?, updated_at = ? WHERE id = ?;`,
    [persistentUri, now, photoId]
  );

  return persistentUri;
}

export async function deletePhotoEvidence(photoId, fileUri) {
  if (fileUri && fileUri.startsWith(EVIDENCE_DIR)) {
    try {
      const info = await FileSystem.getInfoAsync(fileUri);
      if (info.exists) {
        await FileSystem.deleteAsync(fileUri, { idempotent: true });
      }
    } catch {
      // Ignore file cleanup errors if already missing
    }
  }
  return executeNonQuery(`DELETE FROM PhotoEvidence WHERE id = ?;`, [photoId]);
}
