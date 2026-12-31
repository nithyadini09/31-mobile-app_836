import {
  FIRE_SAFETY_ITEMS,
  getFireSafetyChecklist,
  saveFireInspection,
  getFireInspectionHistory,
} from '../src/services/fireSafetyService';

const mockExecuteQuery = jest.fn();
const mockGetFirstRow = jest.fn();
const mockExecuteNonQuery = jest.fn(async () => ({ changes: 1 }));

jest.mock('../src/database/db', () => ({
  executeQuery: (...args) => mockExecuteQuery(...args),
  getFirstRow: (...args) => mockGetFirstRow(...args),
  executeNonQuery: (...args) => mockExecuteNonQuery(...args),
}));

describe('Module 07: Fire Safety Inspection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('defines all 12 required Fire Safety checklist items', () => {
    expect(FIRE_SAFETY_ITEMS).toHaveLength(12);
  });

  it('tracks overdue items and completion accurately', async () => {
    mockExecuteQuery
      .mockResolvedValueOnce(FIRE_SAFETY_ITEMS)
      .mockResolvedValueOnce([
        { id: 'insp_1', checklist_item_id: 'fire_item_1', status: 'Passed', inspected_at: '2026-12-31T00:00:00Z' },
      ])
      .mockResolvedValueOnce([
        { id: 'rem_1', checklist_item_id: 'fire_item_2', due_at: '2020-01-01T00:00:00Z' },
      ]);

    const res = await getFireSafetyChecklist('hh_1');
    expect(res.safeCount).toBe(1);
    expect(res.items.find((i) => i.id === 'fire_item_2').isOverdue).toBe(true);
  });

  it('saves fire inspection with expiry date and next due date', async () => {
    mockGetFirstRow.mockResolvedValueOnce({ id: 'insp_f1', status: 'Passed' });

    const saved = await saveFireInspection({
      householdId: 'hh_1',
      checklistItemId: 'fire_item_2',
      inspectorId: 'user_1',
      status: 'Passed',
      notes: 'Extinguisher valid',
      expiryDate: '2027-12-31T00:00:00Z',
    });

    expect(saved.status).toBe('Passed');
    expect(mockExecuteNonQuery).toHaveBeenCalledTimes(2); // InspectionRecords + Reminders
  });

  it('fetches Fire Safety inspection history', async () => {
    mockExecuteQuery.mockResolvedValueOnce([{ id: 'insp_f1', item_title: 'Fire extinguisher expiry date' }]);
    const history = await getFireInspectionHistory('hh_1');
    expect(history).toHaveLength(1);
  });
});
