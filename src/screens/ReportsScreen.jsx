import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppHeader,
  AppCard,
  AppButton,
  AppInput,
  SectionHeader,
  LoadingIndicator,
  EmptyState,
} from '../components';
import { useAuth } from '../context/AuthContext';
import {
  getReportsAnalytics,
  generateAndPreviewPdf,
  exportAndSharePdf,
} from '../services/reportService';
import { THEME } from '../constants/theme';

export function ReportsScreen() {
  const { user, household } = useAuth();
  const householdId = household?.id;

  const [analytics, setAnalytics] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [pdfBusy, setPdfBusy] = useState(false);

  const loadReports = useCallback(async (filters = {}) => {
    setLoading(true);
    try {
      const data = await getReportsAnalytics(householdId, filters);
      setAnalytics(data);
    } finally {
      setLoading(false);
    }
  }, [householdId]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const data = await getReportsAnalytics(householdId);
        if (active) setAnalytics(data);
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [householdId]);

  function handleApplyFilter() {
    loadReports({
      startDate: startDate.trim() ? new Date(startDate.trim()).toISOString() : undefined,
      endDate: endDate.trim() ? new Date(endDate.trim()).toISOString() : undefined,
    });
  }

  async function handlePreviewPdf() {
    if (!analytics) return;
    setPdfBusy(true);
    try {
      await generateAndPreviewPdf({ household, user, analytics });
    } catch (err) {
      Alert.alert('PDF Preview Failed', err.message || 'Unable to preview PDF.');
    } finally {
      setPdfBusy(false);
    }
  }

  async function handleSharePdf() {
    if (!analytics) return;
    setPdfBusy(true);
    try {
      await exportAndSharePdf({ household, user, analytics });
    } catch (err) {
      Alert.alert('PDF Export Failed', err.message || 'Unable to export PDF.');
    } finally {
      setPdfBusy(false);
    }
  }

  const stats = analytics?.stats || { total: 0, completed: 0, pending: 0, overdue: 0, completionPercent: 0 };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <AppHeader
        title="Reports & Analytics"
        subtitle="SQLite safety metrics & PDF export"
      />

      {loading ? (
        <LoadingIndicator message="Generating analytics..." />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Overall Score */}
          <AppCard style={styles.scoreCard}>
            <Text style={styles.scoreLabel}>Overall Household Score</Text>
            <Text style={styles.scoreValue}>
              {analytics?.overallScore ?? 0} / 100
            </Text>
            <Text style={styles.scoreSub}>
              {analytics?.isProvisional
                ? 'Provisional (incomplete categories)'
                : 'Verified across all 4 categories'}
            </Text>
          </AppCard>

          {/* PDF Actions */}
          <View style={styles.pdfRow}>
            <AppButton
              title="Preview PDF"
              variant="secondary"
              onPress={handlePreviewPdf}
              loading={pdfBusy}
              style={styles.pdfBtn}
            />
            <AppButton
              title="Export & Share PDF"
              onPress={handleSharePdf}
              loading={pdfBusy}
              style={styles.pdfBtn}
            />
          </View>

          {/* Date Range Filter */}
          <SectionHeader title="Historical Date Filter" />
          <AppCard>
            <View style={styles.filterRow}>
              <View style={styles.filterInput}>
                <AppInput
                  label="Start (YYYY-MM-DD)"
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="2026-01-01"
                />
              </View>
              <View style={styles.filterInput}>
                <AppInput
                  label="End (YYYY-MM-DD)"
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="2026-12-31"
                />
              </View>
            </View>
            <AppButton title="Apply Date Filter" variant="outline" onPress={handleApplyFilter} />
          </AppCard>

          {/* Category Comparisons */}
          <SectionHeader title="Category Comparisons" />
          <AppCard>
            {Object.values(analytics?.categoryScores || {}).map((cat) => (
              <View key={cat.name} style={styles.barRow}>
                <View style={styles.barHeader}>
                  <Text style={styles.barLabel}>{cat.name}</Text>
                  <Text style={styles.barValue}>{cat.score}/100</Text>
                </View>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${cat.score}%` }]} />
                </View>
              </View>
            ))}
          </AppCard>

          {/* Completed vs Pending & Hazard Distribution */}
          <SectionHeader title="Inspection & Hazard Distribution" />
          <View style={styles.statsRow}>
            <AppCard style={styles.statCard}>
              <Text style={[styles.statNum, { color: THEME.colors.success }]}>{stats.completed}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </AppCard>
            <AppCard style={styles.statCard}>
              <Text style={[styles.statNum, { color: THEME.colors.secondary }]}>{stats.pending}</Text>
              <Text style={styles.statLabel}>Pending</Text>
            </AppCard>
            <AppCard style={styles.statCard}>
              <Text style={[styles.statNum, { color: THEME.colors.danger }]}>
                {(analytics?.hazardDistribution?.Failed || 0) +
                  (analytics?.hazardDistribution?.['Needs Attention'] || 0)}
              </Text>
              <Text style={styles.statLabel}>Hazards</Text>
            </AppCard>
          </View>

          {/* Monthly Trends */}
          <SectionHeader title="Monthly Trends" />
          {analytics?.monthlyTrends?.length ? (
            analytics.monthlyTrends.map((m) => (
              <AppCard key={m.month} style={styles.trendCard}>
                <Text style={styles.trendTitle}>{m.month}</Text>
                <Text style={styles.trendMeta}>
                  Total: {m.total} • Safe: {m.passed} • Hazards: {m.hazards}
                </Text>
              </AppCard>
            ))
          ) : (
            <EmptyState
              icon="bar-chart-outline"
              title="No Monthly Trend Data"
              description="Complete inspections to view monthly trends."
            />
          )}

          {/* Score History */}
          <SectionHeader title="Historical Score Comparisons" />
          {analytics?.scoreHistory?.length ? (
            analytics.scoreHistory.slice(0, 5).map((h) => (
              <AppCard key={h.id} style={styles.trendCard}>
                <Text style={styles.trendTitle}>Score: {h.score}/100</Text>
                <Text style={styles.trendMeta}>
                  Recorded: {new Date(h.recorded_at).toLocaleString()}
                </Text>
              </AppCard>
            ))
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.colors.background },
  content: { padding: THEME.spacing.md, paddingBottom: THEME.spacing.xl, gap: THEME.spacing.md },
  scoreCard: { backgroundColor: THEME.colors.primary, borderColor: THEME.colors.primary, alignItems: 'center' },
  scoreLabel: { fontSize: THEME.typography.sizes.sm, color: '#CBD5E1' },
  scoreValue: { fontSize: 34, fontWeight: THEME.typography.weights.bold, color: THEME.colors.white, marginVertical: 4 },
  scoreSub: { fontSize: THEME.typography.sizes.xs, color: '#CBD5E1' },
  pdfRow: { flexDirection: 'row', gap: THEME.spacing.sm },
  pdfBtn: { flex: 1 },
  filterRow: { flexDirection: 'row', gap: THEME.spacing.sm },
  filterInput: { flex: 1 },
  barRow: { marginBottom: THEME.spacing.sm },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  barLabel: { fontSize: THEME.typography.sizes.sm, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text },
  barValue: { fontSize: THEME.typography.sizes.sm, fontWeight: THEME.typography.weights.bold, color: THEME.colors.primary },
  barTrack: { height: 8, backgroundColor: THEME.colors.muted, borderRadius: THEME.radius.full, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: THEME.colors.secondary },
  statsRow: { flexDirection: 'row', gap: THEME.spacing.sm },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: THEME.spacing.md },
  statNum: { fontSize: THEME.typography.sizes.xl, fontWeight: THEME.typography.weights.bold },
  statLabel: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.textSecondary, marginTop: 2 },
  trendCard: { marginBottom: THEME.spacing.xs },
  trendTitle: { fontSize: THEME.typography.sizes.md, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text },
  trendMeta: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.textSecondary, marginTop: 2 },
});

export default ReportsScreen;
