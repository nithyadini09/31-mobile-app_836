import {
  persistPhotoFile,
  capturePhotoFromCamera,
  pickPhotosFromGallery,
  savePhotoEvidence,
  getPhotosByInspection,
  replacePhotoEvidence,
  deletePhotoEvidence,
} from '../src/services/photoEvidenceService';

const mockCopyAsync = jest.fn(async () => {});
const mockDeleteAsync = jest.fn(async () => {});
const mockGetInfoAsync = jest.fn(async () => ({ exists: true }));
const mockMakeDirectoryAsync = jest.fn(async () => {});
const mockExecuteQuery = jest.fn(async () => []);
const mockExecuteNonQuery = jest.fn(async () => ({ changes: 1 }));

jest.mock('expo-file-system', () => ({
  documentDirectory: 'file:///app/documents/',
  copyAsync: (...args) => mockCopyAsync(...args),
  deleteAsync: (...args) => mockDeleteAsync(...args),
  getInfoAsync: (...args) => mockGetInfoAsync(...args),
  makeDirectoryAsync: (...args) => mockMakeDirectoryAsync(...args),
}));

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: 'file:///cache/cam1.jpg' }],
  })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchImageLibraryAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: 'file:///cache/gal1.jpg' }, { uri: 'file:///cache/gal2.jpg' }],
  })),
}));

jest.mock('../src/database/db', () => ({
  executeQuery: (...args) => mockExecuteQuery(...args),
  executeNonQuery: (...args) => mockExecuteNonQuery(...args),
}));

describe('Module 09: Photo Evidence Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('persists temporary image to documentDirectory and avoids duplicate copy', async () => {
    const dest = await persistPhotoFile('file:///cache/temp.jpg');
    expect(dest).toContain('file:///app/documents/evidence/');
    expect(mockCopyAsync).toHaveBeenCalledTimes(1);

    const same = await persistPhotoFile(dest);
    expect(same).toBe(dest);
    expect(mockCopyAsync).toHaveBeenCalledTimes(1);
  });

  it('captures from camera and picks multiple from gallery', async () => {
    const camUri = await capturePhotoFromCamera();
    expect(camUri).toContain('file:///app/documents/evidence/');

    const galUris = await pickPhotosFromGallery(true);
    expect(galUris).toHaveLength(2);
  });

  it('saves, lists, replaces, and deletes photo evidence in SQLite', async () => {
    const saved = await savePhotoEvidence('insp_1', 'file:///cache/p1.jpg');
    expect(saved.inspection_id).toBe('insp_1');
    expect(mockExecuteNonQuery).toHaveBeenCalled();

    mockExecuteQuery.mockResolvedValueOnce([saved]);
    const list = await getPhotosByInspection('insp_1');
    expect(list[0].exists).toBe(true);

    const replaced = await replacePhotoEvidence(saved.id, 'file:///cache/p2.jpg');
    expect(replaced).toContain('file:///app/documents/evidence/');

    await deletePhotoEvidence(saved.id, saved.file_uri);
    expect(mockDeleteAsync).toHaveBeenCalled();
  });
});
