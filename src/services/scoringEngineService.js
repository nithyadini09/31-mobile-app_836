import { executeQuery, executeNonQuery } from '../database/db';
import { GAS_CATEGORY_ID, ensureGasChecklistItems } from './gasSafetyService';
import { ELECTRICAL_CATEGORY_ID, ensureElectricalChecklistItems } from './electricalSafetyService';
import { FIRE_CATEGORY_ID, ensureFireChecklistItems } from './fireSafetyService';
import { CHILD_CATEGORY_ID, ensureChildChecklistItems } from './childSafetyService';

export const CATEGORY_WEIGHTS = {
  [GAS_CATEGORY_ID]: { name: 'Gas Safety', weight: 0.25 },
  [ELECTRICAL_CATEGORY_ID]: { name: 'Electrical Safety', weight: 0.25 },
  [FIRE_CATEGORY_ID]: { name: 'Fire Safety', weight: 0.25 },
  [CHILD_CATEGORY_ID]: { name: 'Child Safety', weight: 0.25 },
};

const STATUS_POINTS = {
  Passed: 1.0,
  'Needs Attention': 0.5,
  Failed: 0.0,
  'Not Inspected': 0.0,
};

/**
 * Pure calculation function for unit testing and deterministic scoring.
 * Never treats Not Inspected or empty categories as safe.
 */
export function computeSafetyScore(categoriesData) {
  let weightedSum = 0;
  let isProvisional = false;
  const categoryScores = {};
  const suggestions = [];

  for (const [catId, meta] of Object.entries(CATEGORY_WEIGHTS)) {
    const items = categoriesData[catId] || [];
    const total = items.length;

    if (total === 0) {
      isProvisional = true;
      categoryScores[catId] = {
        name: meta.name,
        score: 0,
        inspected: 0,
        total: 0,
        isIncomplete: true,
      };
      suggestions.push(`Begin ${meta.name} inspections to establish a baseline.`);
      continue;
    }

    let earned = 0;
    let inspected = 0;

    for (const item of items) {
      const status = item.status || 'Not Inspected';
      if (status !== 'Not Inspected') {
        inspected += 1;
      }
      earned += STATUS_POINTS[status] ?? 0;
    }

    const score = Math.round((earned / total) * 100);
    const isIncomplete = inspected < total;
    if (isIncomplete) {
      isProvisional = true;
      suggestions.push(`Complete remaining ${total - inspected} ${meta.name} item(s).`);
    }
    if (score < 80 && inspected > 0) {
      suggestions.push(`Address unresolved issues in ${meta.name} (score: ${score}/100).`);
    }

    categoryScores[catId] = {
      name: meta.name,
      score,
      inspected,
      total,
      isIncomplete,
    };

    weightedSum += score * meta.weight;
  }

  return {
    overallScore: Math.round(weightedSum),
    isProvisional,
    categoryScores,
    suggestions,
  };
}

/**
 * Reads real SQLite inspection records, computes the household safety score,
 * and preserves a historical snapshot in SafetyScoreHistory.
 */
export async function recalculateAndSaveScore(householdId) {
  if (!householdId) {
    return {
      overallScore: 0,
      isProvisional: true,
      categoryScores: {},
      suggestions: ['Set up a household to begin safety scoring.'],
      history: [],
    };
  }

  await Promise.all([
    ensureGasChecklistItems(),
    ensureElectricalChecklistItems(),
    ensureFireChecklistItems(),
    ensureChildChecklistItems(),
  ]);

  const [allItems, allRecords] = await Promise.all([
    executeQuery(`SELECT id, category_id FROM ChecklistItems;`),
    executeQuery(
      `SELECT checklist_item_id, category_id, status, inspected_at
       FROM InspectionRecords
       WHERE household_id = ?
       ORDER BY inspected_at DESC;`,
      [householdId]
    ),
  ]);

  const latestByItem = {};
  for (const rec of allRecords) {
    if (rec.checklist_item_id && !latestByItem[rec.checklist_item_id]) {
      latestByItem[rec.checklist_item_id] = rec.status;
    }
  }

  const categoriesData = {
    [GAS_CATEGORY_ID]: [],
    [ELECTRICAL_CATEGORY_ID]: [],
    [FIRE_CATEGORY_ID]: [],
    [CHILD_CATEGORY_ID]: [],
  };

  for (const item of allItems) {
    if (categoriesData[item.category_id]) {
      categoriesData[item.category_id].push({
        id: item.id,
        status: latestByItem[item.id] || 'Not Inspected',
      });
    }
  }

  const result = computeSafetyScore(categoriesData);
  const now = new Date().toISOString();
  const scoreId = `score_${Date.now()}`;

  await executeNonQuery(
    `INSERT INTO SafetyScoreHistory (id, household_id, score, recorded_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?);`,
    [scoreId, householdId, result.overallScore, now, now, now]
  );

  const history = await executeQuery(
    `SELECT * FROM SafetyScoreHistory WHERE household_id = ? ORDER BY recorded_at DESC LIMIT 10;`,
    [householdId]
  );

  return {
    ...result,
    history,
  };
}
