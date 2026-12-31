import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  ScreenContainer,
  AppHeader,
  AppCard,
  SectionHeader,
  EmptyState,
  AppButton,
} from '../components';
import { THEME } from '../constants/theme';

export function AuditsScreen() {
  return (
    <View style={styles.root}>
      <AppHeader
        title="Safety Audits"
        subtitle="Room-by-room inspection checklists"
      />
      <ScreenContainer>
        <SectionHeader title="Active Checklists" />
        <AppCard>
          <Text style={styles.cardTitle}>Monthly Fire & Electrical Audit</Text>
          <Text style={styles.cardSubtitle}>12 of 15 items verified • Last updated today</Text>
        </AppCard>

        <SectionHeader title="Scheduled Audits" />
        <EmptyState
          icon="clipboard-outline"
          title="No Custom Audits Yet"
          description="Create a tailored safety checklist for your kitchen, garage, or outdoor areas."
          action={<AppButton title="New Audit" onPress={() => {}} />}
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
  cardTitle: {
    fontSize: THEME.typography.sizes.md,
    fontWeight: THEME.typography.weights.semibold,
    color: THEME.colors.text,
  },
  cardSubtitle: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textSecondary,
    marginTop: THEME.spacing.xs,
  },
});

export default AuditsScreen;
