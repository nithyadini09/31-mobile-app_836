import {
  CHILD_SAFETY_ITEMS,
  getChildSafetyChecklist,
  saveChildInspection,
  getChildInspectionHistory,
} from '../src/services/childSafetyService';

const mockExecuteQuery = jest.fn();
const mockGetFirstRow = jest.fn();
const mockExecuteNonQuery = jest.fn(async () => ({ changes: 1 }));

jest.mock('../src/database/db', () => ({
  executeQuery: (...args) => mockExecuteQuery(...args),
  getFirstRow: (...args) => mockGetFirstRow(...args),
  executeNonQuery: (...args) => mockExecuteNonQuery(...args),
}));

describe('Module 08: Child Safety Inspection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('defines all 12 required Child Safety checklist items', () => {
    expect(CHILD_SAFETY_ITEMS).toHaveLength(12);
  });

  it('does not mark Not Inspected items as safe', async () => {
    mockExecuteQuery
      .mockResolvedValueOnce(CHILD_SAFETY_ITEMS)
      .mockResolvedValueOnce([
        { id: 'insp_1', checklist_item_id: 'child_item_1', status: 'Not Inspected', inspected_at: '2026-12-31T00:00:00Z' },
        { id: 'insp_2', checklist_item_id: 'child_item_2', status: 'Passed', inspected_at: '2026-12-31T00:00:00Z' },
      ]);

    const res = await getChildSafetyChecklist('hh_1');
    expect(res.safeCount).toBe(1);
    expect(res.completionPercent).toBe(8);
  });

  it('saves child inspection with corrective action notes and photo evidence', async () => {
    mockGetFirstRow.mockResolvedValueOnce({ id: 'insp_c1', status: 'Needs Attention' });

    const saved = await saveChildInspection({
      householdId: 'hh_1',
      checklistItemId: 'child_item_6',
      inspectorId: 'user_1',
      status: 'Needs Attention',
      notes: 'Medicine box on low shelf',
      correctiveAction: 'Moved to locked top cabinet',
      photoUri: 'pending://photo',
    });

    expect(saved.status).toBe('Needs Attention');
    expect(mockExecuteNonQuery).toHaveBeenCalledTimes(2); // InspectionRecords + PhotoEvidence
  });

  it('fetches Child Safety inspection history', async () => {
    mockExecuteQuery.mockResolvedValueOnce([{ id: 'insp_c1', item_title: 'Medicine storage' }]);
    const history = await getChildInspectionHistory('hh_1');
    expect(history).toHaveLength(1);
  });
});
