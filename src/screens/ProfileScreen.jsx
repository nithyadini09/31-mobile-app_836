import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import {
  ScreenContainer,
  AppHeader,
  AppCard,
  SectionHeader,
} from '../components';
import { THEME } from '../constants/theme';

export function ProfileScreen() {
  return (
    <View style={styles.root}>
      <AppHeader
        title="Profile & Settings"
        subtitle="Application and household preferences"
      />
      <ScreenContainer>
        <SectionHeader title="Application Info" />
        <AppCard>
          <Text style={styles.itemTitle}>HomeSafe Checklist</Text>
          <Text style={styles.itemDetail}>Version 1.0.0 • Android</Text>
          <Text style={styles.itemDetail}>Department of CS • Mentor: Dr. T. DEEPA</Text>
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
  itemTitle: {
    fontSize: THEME.typography.sizes.lg,
    fontWeight: THEME.typography.weights.bold,
    color: THEME.colors.primary,
    marginBottom: THEME.spacing.xs,
  },
  itemDetail: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
});

export default ProfileScreen;
