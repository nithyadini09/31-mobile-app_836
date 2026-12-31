import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  ScreenContainer,
  AppHeader,
  AppCard,
  SectionHeader,
} from '../components';
import { THEME } from '../constants/theme';

const SAMPLE_ALERTS = [
  {
    id: '1',
    title: 'Smoke Detector Battery Low',
    detail: 'Hallway unit reported low voltage.',
    severity: 'Warning',
    color: THEME.colors.warning,
  },
  {
    id: '2',
    title: 'Fire Extinguisher Inspection Due',
    detail: 'Annual pressure gauge check required.',
    severity: 'Urgent',
    color: THEME.colors.danger,
  },
];

export function AlertsScreen() {
  return (
    <View style={styles.root}>
      <AppHeader
        title="Safety Alerts"
        subtitle="Active reminders and hazard notices"
      />
      <ScreenContainer>
        <SectionHeader title="Priority Notifications" />
        {SAMPLE_ALERTS.map((alert) => (
          <AppCard key={alert.id} style={styles.alertCard}>
            <View style={styles.row}>
              <Ionicons name="warning-outline" size={22} color={alert.color} />
              <View style={styles.info}>
                <Text style={styles.title}>{alert.title}</Text>
                <Text style={styles.detail}>{alert.detail}</Text>
              </View>
            </View>
          </AppCard>
        ))}
      </ScreenContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  alertCard: {
    marginBottom: THEME.spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.md,
  },
  info: {
    flex: 1,
  },
  title: {
    fontSize: THEME.typography.sizes.md,
    fontWeight: THEME.typography.weights.semibold,
    color: THEME.colors.text,
  },
  detail: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
});

export default AlertsScreen;
