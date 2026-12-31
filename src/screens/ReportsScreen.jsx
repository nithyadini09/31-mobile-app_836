import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  ScreenContainer,
  AppHeader,
  AppCard,
  SectionHeader,
  EmptyState,
} from '../components';
import { THEME } from '../constants/theme';

export function ReportsScreen() {
  return (
    <View style={styles.root}>
      <AppHeader
        title="Safety Reports"
        subtitle="Compliance summaries and history"
      />
      <ScreenContainer>
        <SectionHeader title="Monthly Summary" />
        <AppCard>
          <Text style={styles.metric}>94% Compliance</Text>
          <Text style={styles.caption}>
            Based on completed household safety audits this month.
          </Text>
        </AppCard>

        <SectionHeader title="Exported Reports" />
        <EmptyState
          icon="bar-chart-outline"
          title="No Exported Reports"
          description="Completed audit reports and PDF summaries will appear here."
        />
      </ScreenContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  metric: {
    fontSize: THEME.typography.sizes.xl,
    fontWeight: THEME.typography.weights.bold,
    color: THEME.colors.success,
  },
  caption: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textSecondary,
    marginTop: THEME.spacing.xs,
  },
});

export default ReportsScreen;
