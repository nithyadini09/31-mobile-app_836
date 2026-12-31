import { getDatabase, resetDatabaseInstance } from '../src/database/db';
import { runMigrations } from '../src/database/migrations';
import { CURRENT_DB_VERSION, INITIAL_CATEGORIES } from '../src/database/schema';
import {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../src/services/categoryService';
import {
  createInspectionRecord,
  getInspectionsByHousehold,
  updateInspectionRecord,
  deleteInspectionRecord,
} from '../src/services/inspectionService';

const mockExec = jest.fn(async () => {});
const mockRun = jest.fn(async () => ({ changes: 1 }));
const mockGetFirst = jest.fn(async () => ({ user_version: 0 }));
const mockGetAll = jest.fn(async () => INITIAL_CATEGORIES);

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => ({
    execAsync: mockExec,
    runAsync: mockRun,
    getFirstAsync: mockGetFirst,
    getAllAsync: mockGetAll,
    withTransactionAsync: async (fn) => fn(),
  })),
}));

describe('Module 03: SQLite Database & Services', () => {
  beforeEach(() => {
    resetDatabaseInstance();
    jest.clearAllMocks();
  });

  it('initializes database and runs v1 migration with initial categories', async () => {
    const db = await getDatabase();
    expect(db).toBeTruthy();
    expect(mockExec).toHaveBeenCalledWith('PRAGMA foreign_keys = ON;');
    expect(mockExec).toHaveBeenCalledWith(`PRAGMA user_version = ${CURRENT_DB_VERSION};`);
    expect(mockRun).toHaveBeenCalledTimes(INITIAL_CATEGORIES.length);
  });

  it('skips migration when user_version is already current', async () => {
    mockGetFirst.mockResolvedValueOnce({ user_version: CURRENT_DB_VERSION });
    const db = await getDatabase();
    const version = await runMigrations(db);
    expect(version).toBe(CURRENT_DB_VERSION);
  });

  it('supports SafetyCategories CRUD', async () => {
    const categories = await getAllCategories();
    expect(categories.length).toBe(4);

    await createCategory({ name: 'Water Safety', description: 'Plumbing & leaks' });
    expect(mockRun).toHaveBeenCalled();

    await updateCategory('cat_gas_safety', { description: 'Updated' });
    await deleteCategory('cat_custom');
    expect(mockRun).toHaveBeenCalled();
  });

  it('supports InspectionRecords CRUD', async () => {
    await createInspectionRecord({
      householdId: 'hh_1',
      categoryId: 'cat_fire_safety',
      inspectorId: 'user_1',
      status: 'Passed',
      notes: 'Smoke detector tested',
    });
    expect(mockRun).toHaveBeenCalled();

    await getInspectionsByHousehold('hh_1');
    expect(mockGetAll).toHaveBeenCalled();

    await updateInspectionRecord('insp_1', { status: 'Needs Attention' });
    await deleteInspectionRecord('insp_1');
    expect(mockRun).toHaveBeenCalled();
  });
});
