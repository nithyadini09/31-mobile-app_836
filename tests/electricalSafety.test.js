import {
  ELECTRICAL_SAFETY_ITEMS,
  getElectricalSafetyChecklist,
  saveElectricalInspection,
  getElectricalInspectionHistory,
} from '../src/services/electricalSafetyService';

const mockExecuteQuery = jest.fn();
const mockGetFirstRow = jest.fn();
const mockExecuteNonQuery = jest.fn(async () => ({ changes: 1 }));

jest.mock('../src/database/db', () => ({
  executeQuery: (...args) => mockExecuteQuery(...args),
  getFirstRow: (...args) => mockGetFirstRow(...args),
  executeNonQuery: (...args) => mockExecuteNonQuery(...args),
}));

describe('Module 06: Electrical Safety Inspection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('defines all 10 required Electrical Safety checklist items', () => {
    expect(ELECTRICAL_SAFETY_ITEMS).toHaveLength(10);
  });

  it('calculates completion and unresolved hazards accurately', async () => {
    mockExecuteQuery
      .mockResolvedValueOnce(ELECTRICAL_SAFETY_ITEMS)
      .mockResolvedValueOnce([
        { id: 'insp_1', checklist_item_id: 'elec_item_1', status: 'Passed', inspected_at: '2026-12-31T00:00:00Z' },
        { id: 'insp_2', checklist_item_id: 'elec_item_2', status: 'Failed', inspected_at: '2026-12-31T00:00:00Z' },
      ]);

    const res = await getElectricalSafetyChecklist('hh_1');
    expect(res.safeCount).toBe(1);
    expect(res.completionPercent).toBe(20);
    expect(res.unresolvedHazards).toHaveLength(1);
  });

  it('saves inspection record with notes and dates', async () => {
    mockGetFirstRow.mockResolvedValueOnce({ id: 'insp_e1', status: 'Failed' });

    const saved = await saveElectricalInspection({
      householdId: 'hh_1',
      checklistItemId: 'elec_item_2',
      inspectorId: 'user_1',
      status: 'Failed',
      notes: 'Frayed wire near kitchen outlet',
      inspectedAt: '2026-12-31T00:00:00Z',
    });

    expect(saved.status).toBe('Failed');
    expect(mockExecuteNonQuery).toHaveBeenCalled();
  });

  it('fetches Electrical Safety inspection history', async () => {
    mockExecuteQuery.mockResolvedValueOnce([{ id: 'insp_e1', item_title: 'Exposed or damaged wires' }]);
    const history = await getElectricalInspectionHistory('hh_1');
    expect(history).toHaveLength(1);
  });
});
