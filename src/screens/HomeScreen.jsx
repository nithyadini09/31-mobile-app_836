import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ScreenContainer,
  AppHeader,
  AppCard,
  SectionHeader,
  AppButton,
} from '../components';
import { THEME } from '../constants/theme';

const QUICK_STATS = [
  { label: 'Safety Score', value: '94%', color: THEME.colors.success, icon: 'shield-checkmark' },
  { label: 'Active Audits', value: '3', color: THEME.colors.secondary, icon: 'clipboard' },
  { label: 'Open Alerts', value: '2', color: THEME.colors.warning, icon: 'alert-circle' },
];

export function HomeScreen() {
  return (
    <View style={styles.root}>
      <AppHeader
        title="HomeSafe Checklist"
        subtitle="Home Safety & Maintenance Hub"
      />
      <ScreenContainer>
        <AppCard style={styles.heroCard}>
          <Text style={styles.heroTitle}>Welcome Back</Text>
          <Text style={styles.heroSubtitle}>
            Keep your home safe with scheduled inspections, maintenance reminders, and instant hazard alerts.
          </Text>
          <AppButton
            title="Start Quick Audit"
            variant="secondary"
            onPress={() => {}}
            style={styles.heroButton}
          />
        </AppCard>

        <SectionHeader title="Overview" />
        <View style={styles.statsRow}>
          {QUICK_STATS.map((item) => (
            <AppCard key={item.label} style={styles.statCard}>
              <Ionicons name={item.icon} size={24} color={item.color} />
              <Text style={styles.statValue}>{item.value}</Text>
              <Text style={styles.statLabel}>{item.label}</Text>
            </AppCard>
          ))}
        </View>

        <SectionHeader title="Upcoming Tasks" actionLabel="View All" onActionPress={() => {}} />
        <AppCard>
          <View style={styles.taskRow}>
            <Ionicons name="flame-outline" size={22} color={THEME.colors.danger} />
            <View style={styles.taskInfo}>
              <Text style={styles.taskTitle}>Smoke Detector Battery Check</Text>
              <Text style={styles.taskMeta}>Due in 3 days • Living Room & Hallway</Text>
            </View>
          </View>
        </AppCard>
      </ScreenContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  heroCard: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  heroTitle: {
    fontSize: THEME.typography.sizes.xl,
    fontWeight: THEME.typography.weights.bold,
    color: THEME.colors.white,
  },
  heroSubtitle: {
    fontSize: THEME.typography.sizes.sm,
    color: '#CBD5E1',
    marginTop: THEME.spacing.xs,
    lineHeight: 20,
  },
  heroButton: {
    marginTop: THEME.spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: THEME.spacing.sm,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: THEME.spacing.md,
  },
  statValue: {
    fontSize: THEME.typography.sizes.xl,
    fontWeight: THEME.typography.weights.bold,
    color: THEME.colors.text,
    marginTop: THEME.spacing.xs,
  },
  statLabel: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.md,
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    fontSize: THEME.typography.sizes.md,
    fontWeight: THEME.typography.weights.semibold,
    color: THEME.colors.text,
  },
  taskMeta: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
});

export default HomeScreen;
