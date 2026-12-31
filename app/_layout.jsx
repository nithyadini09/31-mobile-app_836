import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { LoadingIndicator } from '../src/components';
import { THEME } from '../src/constants/theme';

function AuthGate() {
  const { isLoading, isAuthenticated, hasHousehold } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const currentAuthRoute = segments[1];

    if (!isAuthenticated) {
      if (!inAuthGroup || currentAuthRoute === 'household-setup') {
        router.replace('/(auth)/welcome');
      }
      return;
    }

    if (!hasHousehold) {
      if (!inAuthGroup || currentAuthRoute !== 'household-setup') {
        router.replace('/(auth)/household-setup');
      }
      return;
    }

    if (inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isLoading, isAuthenticated, hasHousehold, segments, router]);

  if (isLoading) {
    return (
      <View style={styles.loadingWrap}>
        <LoadingIndicator message="Restoring session..." />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" backgroundColor={THEME.colors.surface} />
        <AuthGate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: THEME.colors.background,
  },
});
