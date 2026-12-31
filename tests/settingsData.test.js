import {
  addHouseholdMember,
  updateHouseholdMember,
  deleteHouseholdMember,
  getHouseholdMembers,
} from '../src/services/memberService';
import {
  savePreferences,
  getPreferences,
  exportHouseholdBackup,
  validateBackupPayload,
} from '../src/services/settingsService';

const mockExecuteQuery = jest.fn(async () => []);
const mockGetFirstRow = jest.fn();
const mockExecuteNonQuery = jest.fn(async () => ({ changes: 1 }));
const mockStorage = {};

jest.mock('../src/database/db', () => ({
  executeQuery: (...args) => mockExecuteQuery(...args),
  getFirstRow: (...args) => mockGetFirstRow(...args),
  executeNonQuery: (...args) => mockExecuteNonQuery(...args),
  withTransaction: async (fn) => fn({ runAsync: mockExecuteNonQuery }),
}));

jest.mock('../src/services/storageService', () => ({
  getStorageItem: jest.fn(async (k) => mockStorage[k] ?? null),
  setStorageItem: jest.fn(async (k, v) => {
    mockStorage[k] = v;
  }),
}));

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///app/documents/',
  writeAsStringAsync: jest.fn(async () => {}),
  readAsStringAsync: jest.fn(async () => '{}'),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => {}),
}));

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(async () => ({ canceled: true })),
}));

describe('Module 14: Settings, Members & Data Control', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('manages household members (add, edit, list, delete)', async () => {
    mockGetFirstRow.mockResolvedValueOnce({ id: 'mem_1', name: 'Aarav', role: 'Member' });
    const added = await addHouseholdMember({
      householdId: 'hh_1',
      name: 'Aarav',
      role: 'Member',
      contact: 'Son',
    });
    expect(added.name).toBe('Aarav');

    mockGetFirstRow
      .mockResolvedValueOnce(added)
      .mockResolvedValueOnce({ ...added, role: 'Admin' });
    const updated = await updateHouseholdMember('mem_1', { role: 'Admin' });
    expect(updated.role).toBe('Admin');

    await getHouseholdMembers('hh_1');
    expect(mockExecuteQuery).toHaveBeenCalled();

    await deleteHouseholdMember('mem_1');
    expect(mockExecuteNonQuery).toHaveBeenCalled();
  });

  it('persists user preferences', async () => {
    await savePreferences({ notificationsEnabled: false });
    const prefs = await getPreferences();
    expect(prefs.notificationsEnabled).toBe(false);
  });

  it('exports backup without password hashes and validates backup payloads', async () => {
    const { payload } = await exportHouseholdBackup('hh_1');
    expect(payload.app).toBe('HomeSafe Checklist');
    expect(JSON.stringify(payload)).not.toContain('password_hash');

    expect(validateBackupPayload(payload)).toBe(true);
    expect(() => validateBackupPayload({ invalid: true })).toThrow('unrecognized HomeSafe format');
  });
});
