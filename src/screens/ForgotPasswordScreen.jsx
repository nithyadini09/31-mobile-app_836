import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer, AppHeader, AppCard, AppButton } from '../components';
import { THEME } from '../constants/theme';

export function ForgotPasswordScreen() {
  const router = useRouter();

  return (
    <View style={styles.root}>
      <AppHeader
        title="Password Recovery"
        subtitle="Offline-first security notice"
      />
      <ScreenContainer>
        <AppCard>
          <View style={styles.iconWrap}>
            <Ionicons name="information-circle-outline" size={32} color={THEME.colors.warning} />
          </View>
          <Text style={styles.title}>Local Account Recovery</Text>
          <Text style={styles.body}>
            HomeSafe Checklist uses offline-first local authentication. Because there is no cloud server or email backend, we cannot send password reset emails or recover a forgotten password remotely.
          </Text>
          <Text style={styles.body}>
            Your password is stored only as a salted SHA-256 hash on this device. If you forget your password, you can register a new local account on this device.
          </Text>
          <AppButton
            title="Back to Sign In"
            onPress={() => router.back()}
            style={styles.button}
          />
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
  iconWrap: {
    alignItems: 'center',
    marginBottom: THEME.spacing.md,
  },
  title: {
    fontSize: THEME.typography.sizes.lg,
    fontWeight: THEME.typography.weights.bold,
    color: THEME.colors.primary,
    textAlign: 'center',
    marginBottom: THEME.spacing.sm,
  },
  body: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textSecondary,
    lineHeight: 20,
    marginBottom: THEME.spacing.md,
  },
  button: {
    marginTop: THEME.spacing.xs,
  },
});

export default ForgotPasswordScreen;
