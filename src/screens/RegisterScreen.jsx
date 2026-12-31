import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenContainer, AppHeader, AppInput, AppButton, AppCard } from '../components';
import { useAuth } from '../context/AuthContext';
import { validateEmail, validatePassword, validateRequired } from '../utils/validation';
import { THEME } from '../constants/theme';

export function RegisterScreen() {
  const router = useRouter();
  const { register } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    setSubmitError('');
    const nextErrors = {
      fullName: validateRequired(fullName, 'Full name'),
      email: validateEmail(email),
      password: validatePassword(password),
      confirmPassword:
        confirmPassword !== password ? 'Passwords do not match.' : null,
    };
    setErrors(nextErrors);

    if (
      nextErrors.fullName ||
      nextErrors.email ||
      nextErrors.password ||
      nextErrors.confirmPassword
    ) {
      return;
    }

    setLoading(true);
    try {
      await register({ fullName, email, password });
    } catch (err) {
      setSubmitError(err.message || 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <AppHeader
        title="Create Account"
        subtitle="Offline-first local registration"
      />
      <ScreenContainer>
        <AppCard>
          <AppInput
            label="Full Name"
            value={fullName}
            onChangeText={setFullName}
            placeholder="e.g. Priya Sharma"
            error={errors.fullName}
            testID="register-name"
          />
          <AppInput
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
            testID="register-email"
          />
          <AppInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Minimum 6 characters"
            secureTextEntry
            autoCapitalize="none"
            error={errors.password}
            testID="register-password"
          />
          <AppInput
            label="Confirm Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter your password"
            secureTextEntry
            autoCapitalize="none"
            error={errors.confirmPassword}
            testID="register-confirm-password"
          />

          <Text style={styles.notice}>
            Your credentials are hashed with SHA-256 + salt and stored locally in SecureStore on this device.
          </Text>

          {submitError ? <Text style={styles.submitError}>{submitError}</Text> : null}

          <AppButton
            title="Create Account"
            onPress={handleRegister}
            loading={loading}
            testID="register-submit"
          />
        </AppCard>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
            <Text style={styles.linkText}> Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  notice: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    marginBottom: THEME.spacing.md,
    lineHeight: 18,
  },
  submitError: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.danger,
    marginBottom: THEME.spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: THEME.spacing.md,
  },
  footerText: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textSecondary,
  },
  linkText: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: THEME.typography.weights.semibold,
    color: THEME.colors.secondary,
  },
});

export default RegisterScreen;
