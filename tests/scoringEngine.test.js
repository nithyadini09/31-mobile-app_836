import { computeSafetyScore } from '../src/services/scoringEngineService';
import { GAS_CATEGORY_ID } from '../src/services/gasSafetyService';
import { ELECTRICAL_CATEGORY_ID } from '../src/services/electricalSafetyService';
import { FIRE_CATEGORY_ID } from '../src/services/fireSafetyService';
import { CHILD_CATEGORY_ID } from '../src/services/childSafetyService';

describe('Module 12: Household Safety Scoring Engine', () => {
  it('scores 100 and non-provisional when all items across all 4 categories are Passed', () => {
    const res = computeSafetyScore({
      [GAS_CATEGORY_ID]: [{ status: 'Passed' }],
      [ELECTRICAL_CATEGORY_ID]: [{ status: 'Passed' }],
      [FIRE_CATEGORY_ID]: [{ status: 'Passed' }],
      [CHILD_CATEGORY_ID]: [{ status: 'Passed' }],
    });
    expect(res.overallScore).toBe(100);
    expect(res.isProvisional).toBe(false);
  });

  it('scores 0 when all items are Failed or Not Inspected', () => {
    const res = computeSafetyScore({
      [GAS_CATEGORY_ID]: [{ status: 'Failed' }],
      [ELECTRICAL_CATEGORY_ID]: [{ status: 'Not Inspected' }],
      [FIRE_CATEGORY_ID]: [{ status: 'Failed' }],
      [CHILD_CATEGORY_ID]: [{ status: 'Not Inspected' }],
    });
    expect(res.overallScore).toBe(0);
    expect(res.isProvisional).toBe(true);
  });

  it('never gives perfect scores to empty or incomplete categories', () => {
    const res = computeSafetyScore({
      [GAS_CATEGORY_ID]: [],
      [ELECTRICAL_CATEGORY_ID]: [{ status: 'Passed' }, { status: 'Not Inspected' }],
      [FIRE_CATEGORY_ID]: [{ status: 'Needs Attention' }],
      [CHILD_CATEGORY_ID]: [{ status: 'Passed' }],
    });
    expect(res.categoryScores[GAS_CATEGORY_ID].score).toBe(0);
    expect(res.categoryScores[ELECTRICAL_CATEGORY_ID].score).toBe(50);
    expect(res.categoryScores[FIRE_CATEGORY_ID].score).toBe(50);
    expect(res.categoryScores[CHILD_CATEGORY_ID].score).toBe(100);
    expect(res.overallScore).toBe(50);
    expect(res.isProvisional).toBe(true);
  });
});
