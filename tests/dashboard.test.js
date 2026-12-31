import { getDashboardData } from '../src/services/dashboardService';
import { INITIAL_CATEGORIES } from '../src/database/schema';

const mockGetAllCategories = jest.fn(async () => INITIAL_CATEGORIES);
const mockGetFirstRow = jest.fn();
const mockExecuteQuery = jest.fn();

jest.mock('../src/services/categoryService', () => ({
  getAllCategories: () => mockGetAllCategories(),
}));

jest.mock('../src/database/db', () => ({
  getFirstRow: (...args) => mockGetFirstRow(...args),
  executeQuery: (...args) => mockExecuteQuery(...args),
}));

describe('Module 04: Dashboard Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns pending score and zeroed stats when householdId is missing', async () => {
    const data = await getDashboardData(null, 'user_1');
    expect(data.scoreStatus).toBe('pending');
    expect(data.safetyScore).toBeNull();
    expect(data.categories).toHaveLength(4);
    expect(data.stats.total).toBe(0);
  });

  it('aggregates real SQLite counts and keeps score pending without SafetyScoreHistory', async () => {
    mockGetFirstRow
      .mockResolvedValueOnce(null) // SafetyScoreHistory
      .mockResolvedValueOnce({ total: 4, completed: 2, pending: 1 }) // InspectionRecords
      .mockResolvedValueOnce({ overdue: 1 }); // Overdue Reminders

    mockExecuteQuery
      .mockResolvedValueOnce([{ id: 'insp_1', status: 'Failed', category_name: 'Gas Safety' }])
      .mockResolvedValueOnce([{ id: 'rem_1', title: 'Check valve', due_at: '2026-12-31T00:00:00Z' }])
      .mockResolvedValueOnce([{ id: 'insp_1', status: 'Failed', category_name: 'Gas Safety' }]);

    const data = await getDashboardData('hh_1', 'user_1');
    expect(data.scoreStatus).toBe('pending');
    expect(data.safetyScore).toBeNull();
    expect(data.stats).toEqual({
      total: 4,
      completed: 2,
      pending: 1,
      overdue: 1,
      completionPercent: 50,
    });
    expect(data.criticalAlerts).toHaveLength(1);
    expect(data.upcomingReminders).toHaveLength(1);
    expect(data.recentActivity).toHaveLength(1);
  });
});
