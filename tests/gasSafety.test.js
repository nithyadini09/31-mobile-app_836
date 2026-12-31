import {
  GAS_SAFETY_ITEMS,
  getGasSafetyChecklist,
  saveGasInspection,
  getGasInspectionHistory,
} from '../src/services/gasSafetyService';

const mockExecuteQuery = jest.fn();
const mockGetFirstRow = jest.fn();
const mockExecuteNonQuery = jest.fn(async () => ({ changes: 1 }));

jest.mock('../src/database/db', () => ({
  executeQuery: (...args) => mockExecuteQuery(...args),
  getFirstRow: (...args) => mockGetFirstRow(...args),
  executeNonQuery: (...args) => mockExecuteNonQuery(...args),
}));

describe('Module 05: Gas Safety Inspection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('defines all 10 required Gas Safety checklist items', () => {
    expect(GAS_SAFETY_ITEMS).toHaveLength(10);
  });

  it('does not count Not Inspected items as safe or completed', async () => {
    mockExecuteQuery
      .mockResolvedValueOnce(GAS_SAFETY_ITEMS) // ChecklistItems
      .mockResolvedValueOnce([
        { id: 'insp_1', checklist_item_id: 'gas_item_1', status: 'Not Inspected', inspected_at: '2026-12-31T00:00:00Z' },
        { id: 'insp_2', checklist_item_id: 'gas_item_2', status: 'Passed', inspected_at: '2026-12-31T00:00:00Z' },
        { id: 'insp_3', checklist_item_id: 'gas_item_5', status: 'Failed', inspected_at: '2026-12-31T00:00:00Z' },
      ]);

    const res = await getGasSafetyChecklist('hh_1');
    expect(res.safeCount).toBe(1);
    expect(res.completionPercent).toBe(20); // 2 of 10 inspected (Passed + Failed)
    expect(res.unresolvedHazards).toHaveLength(1);
  });

  it('saves and updates inspection records with notes, dates, and photo evidence', async () => {
    mockGetFirstRow.mockResolvedValueOnce({ id: 'insp_new', status: 'Needs Attention' });

    const saved = await saveGasInspection({
      householdId: 'hh_1',
      checklistItemId: 'gas_item_2',
      inspectorId: 'user_1',
      status: 'Needs Attention',
      notes: 'Hose showing wear',
      inspectedAt: '2026-12-31T00:00:00Z',
      nextInspectionAt: '2027-01-31T00:00:00Z',
      photoUri: 'pending://photo',
    });

    expect(saved.status).toBe('Needs Attention');
    // 1 insert InspectionRecords + 1 insert PhotoEvidence + 1 insert Reminders
    expect(mockExecuteNonQuery).toHaveBeenCalledTimes(3);
  });

  it('fetches Gas Safety inspection history', async () => {
    mockExecuteQuery.mockResolvedValueOnce([{ id: 'insp_1', item_title: 'LPG cylinder condition' }]);
    const history = await getGasInspectionHistory('hh_1');
    expect(history).toHaveLength(1);
  });
});
