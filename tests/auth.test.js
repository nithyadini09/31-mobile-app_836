import {
  registerUser,
  loginUser,
  restoreSession,
  logoutUser,
} from '../src/services/authService';
import {
  saveHousehold,
  getHouseholdByUser,
} from '../src/services/householdService';
import {
  validateEmail,
  validatePassword,
  validateMemberCount,
} from '../src/utils/validation';

const mockSecureStore = {};
const mockAsyncStorage = {};

jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(async (k, v) => {
    mockSecureStore[k] = v;
  }),
  getItemAsync: jest.fn(async (k) => mockSecureStore[k] ?? null),
  deleteItemAsync: jest.fn(async (k) => {
    delete mockSecureStore[k];
  }),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(async (k, v) => {
    mockAsyncStorage[k] = v;
  }),
  getItem: jest.fn(async (k) => mockAsyncStorage[k] ?? null),
  removeItem: jest.fn(async (k) => {
    delete mockAsyncStorage[k];
  }),
}));

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA256' },
  getRandomBytesAsync: jest.fn(async () => new Uint8Array([1, 2, 3, 4])),
  digestStringAsync: jest.fn(async (_alg, payload) => `hashed_${payload}`),
}));

describe('Module 02: Authentication, Validation & Household', () => {
  it('validates email, password, and member count', () => {
    expect(validateEmail('bad-email')).toBeTruthy();
    expect(validateEmail('user@example.com')).toBeNull();
    expect(validatePassword('123')).toBeTruthy();
    expect(validatePassword('secret123')).toBeNull();
    expect(validateMemberCount('0')).toBeTruthy();
    expect(validateMemberCount('4')).toBeNull();
  });

  it('registers a user, stores hashed password, and restores session', async () => {
    const user = await registerUser({
      fullName: 'Priya Sharma',
      email: 'priya@example.com',
      password: 'password123',
    });

    expect(user.email).toBe('priya@example.com');
    const rawCreds = JSON.stringify(mockSecureStore);
    expect(rawCreds).not.toContain('password123');

    const restored = await restoreSession();
    expect(restored?.id).toBe(user.id);
  });

  it('logs out, rejects invalid password, and logs back in', async () => {
    await logoutUser();
    expect(await restoreSession()).toBeNull();

    await expect(
      loginUser({ email: 'priya@example.com', password: 'wrong' })
    ).rejects.toThrow('Incorrect password');

    const loggedIn = await loginUser({
      email: 'priya@example.com',
      password: 'password123',
    });
    expect(loggedIn.fullName).toBe('Priya Sharma');
  });

  it('creates and retrieves a household profile', async () => {
    const user = await restoreSession();
    const saved = await saveHousehold(user.id, {
      name: 'Sharma Residence',
      address: '12 MG Road',
      type: 'Apartment',
      memberCount: 4,
    });

    expect(saved.name).toBe('Sharma Residence');
    const fetched = await getHouseholdByUser(user.id);
    expect(fetched?.memberCount).toBe(4);
  });
});
