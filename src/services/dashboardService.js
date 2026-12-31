import { executeQuery, getFirstRow } from '../database/db';
import { getAllCategories } from './categoryService';
import { recalculateAndSaveScore } from './scoringEngineService';

/**
 * Loads all dynamic dashboard metrics for a household from SQLite.
 * Prepares the interface for the Module 12 scoring engine without faking scores.
 */
export async function getDashboardData(householdId, userId) {
  if (!householdId) {
    return {
      categories: await getAllCategories(),
      safetyScore: null,
      scoreStatus: 'pending',
      stats: {
        total: 0,
        completed: 0,
        pending: 0,
        overdue: 0,
        completionPercent: 0,
      },
      criticalAlerts: [],
      upcomingReminders: [],
      recentActivity: [],
    };
  }

  const nowIso = new Date().toISOString();

  const [
    categories,
    scoreResult,
    inspectionCounts,
    overdueRow,
    criticalAlerts,
    upcomingReminders,
    recentActivity,
  ] = await Promise.all([
    getAllCategories(),
    recalculateAndSaveScore(householdId),
    getFirstRow(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'Passed' THEN 1 ELSE 0 END) AS completed,
         SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending
       FROM InspectionRecords
       WHERE household_id = ?;`,
      [householdId]
    ),
    getFirstRow(
      `SELECT COUNT(*) AS overdue
       FROM Reminders
       WHERE household_id = ? AND is_completed = 0 AND due_at < ?;`,
      [householdId, nowIso]
    ),
    executeQuery(
      `SELECT ir.id, ir.status, ir.notes, ir.inspected_at, sc.name AS category_name
       FROM InspectionRecords ir
       LEFT JOIN SafetyCategories sc ON ir.category_id = sc.id
       WHERE ir.household_id = ? AND ir.status IN ('Failed', 'Needs Attention')
       ORDER BY ir.inspected_at DESC
       LIMIT 5;`,
      [householdId]
    ),
    executeQuery(
      `SELECT id, title, due_at, checklist_item_id
       FROM Reminders
       WHERE household_id = ? AND is_completed = 0
       ORDER BY due_at ASC
       LIMIT 5;`,
      [householdId]
    ),
    executeQuery(
      `SELECT ir.id, ir.status, ir.notes, ir.inspected_at, sc.name AS category_name
       FROM InspectionRecords ir
       LEFT JOIN SafetyCategories sc ON ir.category_id = sc.id
       WHERE ir.household_id = ?
       ORDER BY ir.inspected_at DESC
       LIMIT 5;`,
      [householdId]
    ),
  ]);

  const total = Number(inspectionCounts?.total || 0);
  const completed = Number(inspectionCounts?.completed || 0);
  const pending = Number(inspectionCounts?.pending || 0);
  const overdue = Number(overdueRow?.overdue || 0);
  const completionPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    categories,
    safetyScore: scoreResult.overallScore,
    scoreStatus: 'available',
    isProvisional: scoreResult.isProvisional,
    categoryScores: scoreResult.categoryScores,
    suggestions: scoreResult.suggestions,
    scoreHistory: scoreResult.history,
    stats: {
      total,
      completed,
      pending,
      overdue,
      completionPercent,
    },
    criticalAlerts,
    upcomingReminders,
    recentActivity,
  };
}
