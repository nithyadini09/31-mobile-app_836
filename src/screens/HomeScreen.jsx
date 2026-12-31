import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppHeader,
  AppCard,
  SectionHeader,
  AppButton,
  LoadingIndicator,
  EmptyState,
} from '../components';
import { useAuth } from '../context/AuthContext';
import { getDashboardData } from '../services/dashboardService';
import { THEME } from '../constants/theme';

export function HomeScreen() {
  const router = useRouter();
  const { user, household } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const householdId = household?.id;
  const userId = user?.id;

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError('');

    try {
      const result = await getDashboardData(householdId, userId);
      setData(result);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [householdId, userId]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const result = await getDashboardData(householdId, userId);
        if (active) setData(result);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [householdId, userId]);

  const stats = data?.stats || {
    total: 0,
    completed: 0,
    pending: 0,
    overdue: 0,
    completionPercent: 0,
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <AppHeader
        title={`Welcome, ${user?.fullName?.split(' ')[0] || 'Homeowner'}`}
        subtitle={household?.name || 'No Household Selected'}
      />

      {loading ? (
        <LoadingIndicator message="Loading safety dashboard..." />
      ) : error ? (
        <View style={styles.errorWrap}>
          <EmptyState
            icon="alert-circle-outline"
            title="Unable to Load Dashboard"
            description={error}
            action={<AppButton title="Retry" onPress={() => loadDashboard(false)} />}
          />
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadDashboard(true)}
              colors={[THEME.colors.secondary]}
            />
          }
        >
          {/* Overall Safety Score */}
          <AppCard style={styles.scoreCard}>
            <View style={styles.scoreHeader}>
              <View>
                <Text style={styles.scoreLabel}>Overall Safety Score</Text>
                <Text style={styles.scoreSub}>
                  {data?.isProvisional
                    ? 'Provisional score (incomplete categories)'
                    : 'Verified from all 4 safety categories'}
                </Text>
              </View>
              <View style={styles.scoreBadge}>
                <Text style={styles.scoreValue}>
                  {data?.safetyScore !== null ? `${data.safetyScore}` : '--'}
                </Text>
                <Text style={styles.scoreMax}>/ 100</Text>
              </View>
            </View>

            {/* Inspection Completion Progress */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Inspection Completion</Text>
                <Text style={styles.progressPct}>{stats.completionPercent}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${stats.completionPercent}%` },
                  ]}
                />
              </View>
            </View>
          </AppCard>

          {/* Inspection Metrics */}
          <View style={styles.metricsRow}>
            <AppCard style={styles.metricCard}>
              <Text style={[styles.metricValue, { color: THEME.colors.success }]}>
                {stats.completed}
              </Text>
              <Text style={styles.metricLabel}>Completed</Text>
            </AppCard>
            <AppCard style={styles.metricCard}>
              <Text style={[styles.metricValue, { color: THEME.colors.secondary }]}>
                {stats.pending}
              </Text>
              <Text style={styles.metricLabel}>Pending</Text>
            </AppCard>
            <AppCard style={styles.metricCard}>
              <Text style={[styles.metricValue, { color: THEME.colors.danger }]}>
                {stats.overdue}
              </Text>
              <Text style={styles.metricLabel}>Overdue</Text>
            </AppCard>
          </View>

          {/* Quick Actions */}
          <SectionHeader title="Quick Actions" />
          <View style={styles.actionsRow}>
            <AppButton
              title="Start Audit"
              variant="secondary"
              onPress={() => router.push('/(tabs)/audits')}
              style={styles.actionBtn}
            />
            <AppButton
              title="View Alerts"
              variant="outline"
              onPress={() => router.push('/(tabs)/alerts')}
              style={styles.actionBtn}
            />
            <AppButton
              title="Emergency"
              variant="danger"
              onPress={() => router.push('/emergency-contacts')}
              style={styles.actionBtn}
            />
          </View>

          {/* Four Safety Categories */}
          <SectionHeader title="Safety Categories" />
          <View style={styles.categoryGrid}>
            {(data?.categories || []).map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={styles.categoryTouch}
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: '/(tabs)/audits',
                    params: { categoryId: cat.id, categoryName: cat.name },
                  })
                }
              >
                <AppCard style={styles.categoryCard}>
                  <Ionicons
                    name={cat.icon || 'shield-checkmark-outline'}
                    size={26}
                    color={cat.color || THEME.colors.primary}
                  />
                  <Text style={styles.categoryName}>{cat.name}</Text>
                  <Text style={styles.categoryScore}>
                    {data?.categoryScores?.[cat.id]?.score ?? 0}/100
                  </Text>
                </AppCard>
              </TouchableOpacity>
            ))}
          </View>

          {/* Critical Unresolved Hazard Alerts */}
          <SectionHeader
            title="Critical Hazard Alerts"
            actionLabel="All Alerts"
            onActionPress={() => router.push('/(tabs)/alerts')}
          />
          {data?.criticalAlerts?.length ? (
            data.criticalAlerts.map((alert) => (
              <TouchableOpacity
                key={alert.id}
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: '/(tabs)/alerts',
                    params: { recordId: alert.id },
                  })
                }
              >
                <AppCard style={styles.listCard}>
                  <View style={styles.listRow}>
                    <Ionicons name="warning-outline" size={22} color={THEME.colors.danger} />
                    <View style={styles.listInfo}>
                      <Text style={styles.listTitle}>
                        {alert.category_name || 'Safety Hazard'} • {alert.status}
                      </Text>
                      <Text style={styles.listMeta} numberOfLines={1}>
                        {alert.notes || 'Requires immediate inspection'}
                      </Text>
                    </View>
                  </View>
                </AppCard>
              </TouchableOpacity>
            ))
          ) : (
            <EmptyState
              icon="checkmark-circle-outline"
              title="No Critical Hazard Alerts"
              description="Unresolved failed or attention-needed inspections will appear here."
            />
          )}

          {/* Upcoming Inspection Reminders */}
          <SectionHeader
            title="Upcoming Reminders"
            actionLabel="Audits"
            onActionPress={() => router.push('/(tabs)/audits')}
          />
          {data?.upcomingReminders?.length ? (
            data.upcomingReminders.map((rem) => (
              <TouchableOpacity
                key={rem.id}
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: '/(tabs)/audits',
                    params: { reminderId: rem.id },
                  })
                }
              >
                <AppCard style={styles.listCard}>
                  <View style={styles.listRow}>
                    <Ionicons name="calendar-outline" size={22} color={THEME.colors.warning} />
                    <View style={styles.listInfo}>
                      <Text style={styles.listTitle}>{rem.title}</Text>
                      <Text style={styles.listMeta}>
                        Due: {new Date(rem.due_at).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>
                </AppCard>
              </TouchableOpacity>
            ))
          ) : (
            <EmptyState
              icon="calendar-outline"
              title="No Upcoming Reminders"
              description="Scheduled inspection reminders will appear here."
            />
          )}

          {/* Recent Inspection Activity */}
          <SectionHeader
            title="Recent Activity"
            actionLabel="Reports"
            onActionPress={() => router.push('/(tabs)/reports')}
          />
          {data?.recentActivity?.length ? (
            data.recentActivity.map((act) => (
              <AppCard key={act.id} style={styles.listCard}>
                <View style={styles.listRow}>
                  <Ionicons name="clipboard-outline" size={22} color={THEME.colors.secondary} />
                  <View style={styles.listInfo}>
                    <Text style={styles.listTitle}>
                      {act.category_name || 'Inspection'} • {act.status}
                    </Text>
                    <Text style={styles.listMeta}>
                      {new Date(act.inspected_at).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              </AppCard>
            ))
          ) : (
            <EmptyState
              icon="time-outline"
              title="No Recent Activity"
              description="Completed and pending inspection records will appear here."
            />
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: THEME.spacing.md,
    paddingBottom: THEME.spacing.xl,
    gap: THEME.spacing.md,
  },
  errorWrap: {
    padding: THEME.spacing.md,
  },
  scoreCard: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  scoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scoreLabel: {
    fontSize: THEME.typography.sizes.lg,
    fontWeight: THEME.typography.weights.bold,
    color: THEME.colors.white,
  },
  scoreSub: {
    fontSize: THEME.typography.sizes.xs,
    color: '#CBD5E1',
    marginTop: 2,
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: THEME.spacing.md,
    paddingVertical: THEME.spacing.xs,
    borderRadius: THEME.radius.md,
  },
  scoreValue: {
    fontSize: THEME.typography.sizes.xxl,
    fontWeight: THEME.typography.weights.bold,
    color: THEME.colors.white,
  },
  scoreMax: {
    fontSize: THEME.typography.sizes.sm,
    color: '#CBD5E1',
    marginLeft: 2,
  },
  progressSection: {
    marginTop: THEME.spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: THEME.spacing.xs,
  },
  progressLabel: {
    fontSize: THEME.typography.sizes.xs,
    color: '#CBD5E1',
  },
  progressPct: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: THEME.typography.weights.bold,
    color: THEME.colors.white,
  },
  progressTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: THEME.radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: THEME.colors.success,
    borderRadius: THEME.radius.full,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: THEME.spacing.sm,
  },
  metricCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: THEME.spacing.md,
  },
  metricValue: {
    fontSize: THEME.typography.sizes.xl,
    fontWeight: THEME.typography.weights.bold,
  },
  metricLabel: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: THEME.spacing.sm,
  },
  actionBtn: {
    flex: 1,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: THEME.spacing.sm,
  },
  categoryTouch: {
    width: '48.5%',
  },
  categoryCard: {
    alignItems: 'center',
    paddingVertical: THEME.spacing.md,
    gap: THEME.spacing.xs,
  },
  categoryName: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: THEME.typography.weights.semibold,
    color: THEME.colors.text,
    textAlign: 'center',
  },
  categoryScore: {
    fontSize: THEME.typography.sizes.xs,
    fontWeight: THEME.typography.weights.bold,
    color: THEME.colors.secondary,
  },
  listCard: {
    marginBottom: THEME.spacing.xs,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.md,
  },
  listInfo: {
    flex: 1,
  },
  listTitle: {
    fontSize: THEME.typography.sizes.md,
    fontWeight: THEME.typography.weights.semibold,
    color: THEME.colors.text,
  },
  listMeta: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
});

export default HomeScreen;
