import { Linking } from 'react-native';
import {
  DEFAULT_INDIAN_EMERGENCY_NUMBERS,
  validatePhoneNumber,
  openPhoneDialer,
  createEmergencyContact,
  updateEmergencyContact,
  deleteEmergencyContact,
  getEmergencyContacts,
} from '../src/services/emergencyContactService';

const mockExecuteQuery = jest.fn(async () => []);
const mockGetFirstRow = jest.fn();
const mockExecuteNonQuery = jest.fn(async () => ({ changes: 1 }));

jest.mock('../src/database/db', () => ({
  executeQuery: (...args) => mockExecuteQuery(...args),
  getFirstRow: (...args) => mockGetFirstRow(...args),
  executeNonQuery: (...args) => mockExecuteNonQuery(...args),
}));

jest.mock('react-native', () => ({
  Linking: {
    canOpenURL: jest.fn(async () => true),
    openURL: jest.fn(async () => true),
  },
}));

describe('Module 10: Emergency Contact Management', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('includes India-specific default emergency numbers 112, 101, 108', () => {
    const phones = DEFAULT_INDIAN_EMERGENCY_NUMBERS.map((n) => n.phone);
    expect(phones).toEqual(['112', '101', '108']);
  });

  it('validates phone numbers and opens dialer without auto-calling', async () => {
    expect(validatePhoneNumber('abc')).toBeTruthy();
    expect(validatePhoneNumber('+919876543210')).toBeNull();

    await openPhoneDialer('112');
    expect(Linking.openURL).toHaveBeenCalledWith('tel:112');
  });

  it('creates, updates, lists, and deletes custom emergency contacts', async () => {
    mockGetFirstRow.mockResolvedValueOnce({
      id: 'ec_1',
      name: 'Dr. Mehta',
      phone: '9876543210',
      relation: 'Doctor | 24/7',
      is_primary: 1,
    });

    const created = await createEmergencyContact({
      householdId: 'hh_1',
      name: 'Dr. Mehta',
      category: 'Doctor',
      phone: '9876543210',
      notes: '24/7',
      isFavourite: true,
    });
    expect(created.name).toBe('Dr. Mehta');

    mockGetFirstRow
      .mockResolvedValueOnce(created)
      .mockResolvedValueOnce({ ...created, name: 'Dr. R. Mehta' });
    const updated = await updateEmergencyContact('ec_1', { name: 'Dr. R. Mehta' });
    expect(updated.name).toBe('Dr. R. Mehta');

    await getEmergencyContacts('hh_1');
    expect(mockExecuteQuery).toHaveBeenCalled();

    await deleteEmergencyContact('ec_1');
    expect(mockExecuteNonQuery).toHaveBeenCalled();
  });
});
