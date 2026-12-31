import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  getReportsAnalytics,
  buildReportHtml,
  generateAndPreviewPdf,
  exportAndSharePdf,
} from '../src/services/reportService';

const mockExecuteQuery = jest.fn();
const mockGetFirstRow = jest.fn();

jest.mock('../src/database/db', () => ({
  executeQuery: (...args) => mockExecuteQuery(...args),
  getFirstRow: (...args) => mockGetFirstRow(...args),
}));

jest.mock('../src/services/scoringEngineService', () => ({
  recalculateAndSaveScore: jest.fn(async () => ({
    overallScore: 75,
    isProvisional: false,
    categoryScores: {
      cat_gas_safety: { name: 'Gas Safety', score: 100, inspected: 10, total: 10, isIncomplete: false },
    },
    suggestions: ['Keep up regular checks'],
    history: [{ id: 's1', score: 75, recorded_at: '2026-12-31T00:00:00Z' }],
  })),
}));

jest.mock('expo-print', () => ({
  printAsync: jest.fn(async () => {}),
  printToFileAsync: jest.fn(async () => ({ uri: 'file:///cache/report.pdf' })),
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => {}),
}));

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///app/documents/',
  moveAsync: jest.fn(async () => {}),
}));

describe('Module 13: Reports and Analytics', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('aggregates real SQLite records with date filters', async () => {
    mockExecuteQuery.mockResolvedValueOnce([
      { id: 'r1', status: 'Passed', inspected_at: '2026-12-10T00:00:00Z' },
      { id: 'r2', status: 'Failed', inspected_at: '2026-12-15T00:00:00Z' },
    ]);
    mockGetFirstRow.mockResolvedValueOnce({ overdue: 1 });

    const res = await getReportsAnalytics('hh_1', {
      startDate: '2026-12-01T00:00:00Z',
      endDate: '2026-12-31T23:59:59Z',
    });

    expect(res.overallScore).toBe(75);
    expect(res.stats.completed).toBe(1);
    expect(res.hazardDistribution.Failed).toBe(1);
    expect(res.monthlyTrends).toHaveLength(1);
  });

  it('builds HTML and previews/shares PDF with meaningful filename', async () => {
    const analytics = {
      overallScore: 75,
      isProvisional: false,
      categoryScores: {},
      records: [],
      suggestions: [],
    };
    const html = buildReportHtml({
      household: { name: 'Sharma Residence', type: 'Apartment' },
      user: { fullName: 'Priya' },
      analytics,
    });
    expect(html).toContain('HomeSafe Checklist');
    expect(html).toContain('Sharma Residence');

    await generateAndPreviewPdf({ household: { name: 'Sharma Residence' }, user: {}, analytics });
    expect(Print.printAsync).toHaveBeenCalledTimes(1);

    const exportedUri = await exportAndSharePdf({
      household: { name: 'Sharma Residence' },
      user: {},
      analytics,
    });
    expect(exportedUri).toContain('HomeSafe_Report_Sharma_Residence_');
    expect(Sharing.shareAsync).toHaveBeenCalledTimes(1);
  });
});
