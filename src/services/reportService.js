import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { executeQuery, getFirstRow } from '../database/db';
import { recalculateAndSaveScore } from './scoringEngineService';

/**
 * Loads real SQLite analytics and historical inspection records for a household.
 * Never invents statistics.
 */
export async function getReportsAnalytics(householdId, { startDate, endDate } = {}) {
  if (!householdId) {
    return {
      overallScore: 0,
      isProvisional: true,
      categoryScores: {},
      suggestions: [],
      scoreHistory: [],
      stats: { total: 0, completed: 0, pending: 0, overdue: 0, completionPercent: 0 },
      hazardDistribution: { Failed: 0, 'Needs Attention': 0 },
      monthlyTrends: [],
      records: [],
    };
  }

  const scoreResult = await recalculateAndSaveScore(householdId);

  let dateClause = '';
  const params = [householdId];
  if (startDate) {
    dateClause += ' AND ir.inspected_at >= ?';
    params.push(startDate);
  }
  if (endDate) {
    dateClause += ' AND ir.inspected_at <= ?';
    params.push(endDate);
  }

  const [records, overdueRow] = await Promise.all([
    executeQuery(
      `SELECT ir.*, sc.name AS category_name, ci.title AS item_title
       FROM InspectionRecords ir
       LEFT JOIN SafetyCategories sc ON ir.category_id = sc.id
       LEFT JOIN ChecklistItems ci ON ir.checklist_item_id = ci.id
       WHERE ir.household_id = ?${dateClause}
       ORDER BY ir.inspected_at DESC;`,
      params
    ),
    getFirstRow(
      `SELECT COUNT(*) AS overdue FROM Reminders
       WHERE household_id = ? AND is_completed = 0 AND due_at < ?;`,
      [householdId, new Date().toISOString()]
    ),
  ]);

  let completed = 0;
  let pending = 0;
  let failed = 0;
  let needsAttention = 0;
  const monthMap = {};

  for (const rec of records) {
    if (rec.status === 'Passed') completed += 1;
    else if (rec.status === 'Pending' || rec.status === 'Not Inspected') pending += 1;
    else if (rec.status === 'Failed') failed += 1;
    else if (rec.status === 'Needs Attention') needsAttention += 1;

    const monthKey = (rec.inspected_at || '').slice(0, 7) || 'Unknown';
    if (!monthMap[monthKey]) {
      monthMap[monthKey] = { month: monthKey, total: 0, passed: 0, hazards: 0 };
    }
    monthMap[monthKey].total += 1;
    if (rec.status === 'Passed') monthMap[monthKey].passed += 1;
    if (rec.status === 'Failed' || rec.status === 'Needs Attention') {
      monthMap[monthKey].hazards += 1;
    }
  }

  const total = records.length;
  const overdue = Number(overdueRow?.overdue || 0);
  const completionPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    overallScore: scoreResult.overallScore,
    isProvisional: scoreResult.isProvisional,
    categoryScores: scoreResult.categoryScores,
    suggestions: scoreResult.suggestions,
    scoreHistory: scoreResult.history,
    stats: { total, completed, pending, overdue, completionPercent },
    hazardDistribution: { Failed: failed, 'Needs Attention': needsAttention },
    monthlyTrends: Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month)),
    records,
  };
}

export function buildReportHtml({ household, user, analytics }) {
  const generatedAt = new Date().toLocaleString();
  const categoryRows = Object.values(analytics.categoryScores || {})
    .map(
      (cat) => `
      <tr>
        <td>${cat.name}</td>
        <td>${cat.score}/100</td>
        <td>${cat.inspected}/${cat.total}</td>
        <td>${cat.isIncomplete ? 'Provisional' : 'Complete'}</td>
      </tr>`
    )
    .join('');

  const hazardRows = (analytics.records || [])
    .filter((r) => r.status === 'Failed' || r.status === 'Needs Attention')
    .slice(0, 15)
    .map(
      (r) => `
      <tr>
        <td>${r.category_name || 'General'}</td>
        <td>${r.item_title || 'Checklist Item'}</td>
        <td>${r.status}</td>
        <td>${new Date(r.inspected_at).toLocaleDateString()}</td>
        <td>${r.notes || '-'}</td>
      </tr>`
    )
    .join('');

  const recsHtml = (analytics.suggestions || [])
    .map((s) => `<li>${s}</li>`)
    .join('');

  return `
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; color: #1E293B; padding: 24px; }
          h1 { color: #142B4A; margin-bottom: 4px; }
          .meta { color: #64748B; font-size: 12px; margin-bottom: 20px; }
          .score-box { background: #142B4A; color: #FFF; padding: 16px; border-radius: 8px; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12px; }
          th, td { border: 1px solid #E2E8F0; padding: 8px; text-align: left; }
          th { background: #F5F7FA; color: #142B4A; }
          .disclaimer { font-size: 11px; color: #64748B; border-top: 1px solid #E2E8F0; padding-top: 12px; margin-top: 24px; }
        </style>
      </head>
      <body>
        <h1>HomeSafe Checklist – Safety Report</h1>
        <div class="meta">
          Household: <strong>${household?.name || 'N/A'}</strong> (${household?.type || 'Home'})<br/>
          Prepared for: ${user?.fullName || 'Homeowner'}<br/>
          Generated: ${generatedAt}
        </div>

        <div class="score-box">
          <strong>Overall Safety Score: ${analytics.overallScore} / 100</strong>
          ${analytics.isProvisional ? ' (Provisional – Incomplete Categories)' : ''}
        </div>

        <h3>Category Summary</h3>
        <table>
          <tr><th>Category</th><th>Score</th><th>Inspected</th><th>Status</th></tr>
          ${categoryRows || '<tr><td colspan="4">No category data</td></tr>'}
        </table>

        <h3>Unresolved Hazards</h3>
        <table>
          <tr><th>Category</th><th>Item</th><th>Status</th><th>Date</th><th>Notes</th></tr>
          ${hazardRows || '<tr><td colspan="5">No unresolved hazards recorded.</td></tr>'}
        </table>

        <h3>Recommendations</h3>
        <ul>${recsHtml || '<li>Continue regular monthly safety inspections.</li>'}</ul>

        <div class="disclaimer">
          <strong>Safety Disclaimer:</strong> This report is generated from self-recorded household inspections in HomeSafe Checklist. It does not replace certified professional gas, electrical, or fire safety inspections.
        </div>
      </body>
    </html>
  `;
}

export async function generateAndPreviewPdf(params) {
  const html = buildReportHtml(params);
  await Print.printAsync({ html });
}

export async function exportAndSharePdf(params) {
  const html = buildReportHtml(params);
  const { uri } = await Print.printToFileAsync({ html });

  const safeName = (params.household?.name || 'Household').replace(/[^a-zA-Z0-9]/g, '_');
  const dateStr = new Date().toISOString().slice(0, 10);
  const targetUri = `${FileSystem.documentDirectory}HomeSafe_Report_${safeName}_${dateStr}.pdf`;

  await FileSystem.moveAsync({ from: uri, to: targetUri });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(targetUri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Share HomeSafe Safety Report',
    });
  }
  return targetUri;
}
