import React from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import { THEME } from '../constants/theme';

export function LoadingIndicator({ message = 'Loading...', size = 'large' }) {
  return (
    <View style={styles.container}>
      <ActivityIndicator size={size} color={THEME.colors.secondary} />
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: THEME.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    marginTop: THEME.spacing.sm,
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.textSecondary,
  },
});

export default LoadingIndicator;
