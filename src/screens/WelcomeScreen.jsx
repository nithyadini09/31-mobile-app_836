import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer, AppButton, AppCard } from '../components';
import { THEME } from '../constants/theme';

const HIGHLIGHTS = [
  {
    icon: 'shield-checkmark-outline',
    title: 'Room-by-Room Safety Audits',
    description: 'Track fire, electrical, and structural checks across your home.',
  },
  {
    icon: 'notifications-outline',
    title: 'Timely Hazard Alerts',
    description: 'Never miss smoke detector, extinguisher, or seasonal maintenance.',
  },
  {
    icon: 'lock-closed-outline',
    title: 'Offline-First Privacy',
    description: 'Your household data and credentials stay securely on your device.',
  },
];

export function WelcomeScreen() {
  const router = useRouter();

  return (
    <ScreenContainer>
      <View style={styles.hero}>
        <View style={styles.badge}>
          <Ionicons name="home" size={36} color={THEME.colors.white} />
        </View>
        <Text style={styles.title}>HomeSafe Checklist</Text>
        <Text style={styles.subtitle}>
          Your offline-first companion for household safety audits, maintenance tracking, and peace of mind.
        </Text>
      </View>

      <View style={styles.highlights}>
        {HIGHLIGHTS.map((item) => (
          <AppCard key={item.title} style={styles.card}>
            <View style={styles.row}>
              <View style={styles.iconBox}>
                <Ionicons name={item.icon} size={22} color={THEME.colors.secondary} />
              </View>
              <View style={styles.cardText}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardDesc}>{item.description}</Text>
              </View>
            </View>
          </AppCard>
        ))}
      </View>

      <View style={styles.actions}>
        <AppButton
          title="Get Started"
          onPress={() => router.push('/(auth)/register')}
        />
        <AppButton
          title="I Already Have an Account"
          variant="outline"
          onPress={() => router.push('/(auth)/login')}
          style={styles.secondaryBtn}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    paddingVertical: THEME.spacing.lg,
  },
  badge: {
    width: 72,
    height: 72,
    borderRadius: THEME.radius.xl,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: THEME.spacing.md,
  },
  title: {
    fontSize: THEME.typography.sizes.xxl,
    fontWeight: THEME.typography.weights.bold,
    color: THEME.colors.primary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: THEME.typography.sizes.md,
    color: THEME.colors.textSecondary,
    textAlign: 'center',
    marginTop: THEME.spacing.sm,
    lineHeight: 22,
  },
  highlights: {
    gap: THEME.spacing.sm,
  },
  card: {
    paddingVertical: THEME.spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: THEME.spacing.md,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: THEME.typography.sizes.md,
    fontWeight: THEME.typography.weights.semibold,
    color: THEME.colors.text,
  },
  cardDesc: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
  actions: {
    marginTop: THEME.spacing.md,
    gap: THEME.spacing.sm,
  },
  secondaryBtn: {
    marginTop: THEME.spacing.xs,
  },
});

export default WelcomeScreen;
