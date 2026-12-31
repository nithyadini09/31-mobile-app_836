import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  ScreenContainer,
  AppHeader,
  AppCard,
  SectionHeader,
} from '../components';
import { THEME } from '../constants/theme';

export function AuditsScreen() {
  const router = useRouter();

  return (
    <View style={styles.root}>
      <AppHeader
        title="Safety Audits"
        subtitle="Room-by-room inspection checklists"
      />
      <ScreenContainer>
        <SectionHeader title="Available Safety Audits" />
        <TouchableOpacity activeOpacity={0.8} onPress={() => router.push('/gas-safety')}>
          <AppCard style={styles.auditCard}>
            <View style={styles.row}>
              <Ionicons name="flame-outline" size={26} color={THEME.colors.danger} />
              <View style={styles.info}>
                <Text style={styles.cardTitle}>Gas Safety Inspection</Text>
                <Text style={styles.cardSubtitle}>
                  10-point LPG cylinder, hose, regulator & ventilation audit
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={THEME.colors.textSecondary} />
            </View>
          </AppCard>
        </TouchableOpacity>

        <TouchableOpacity activeOpacity={0.8} onPress={() => router.push('/electrical-safety')}>
          <AppCard style={styles.auditCard}>
            <View style={styles.row}>
              <Ionicons name="flash-outline" size={26} color={THEME.colors.warning} />
              <View style={styles.info}>
                <Text style={styles.cardTitle}>Electrical Safety Inspection</Text>
                <Text style={styles.cardSubtitle}>
                  10-point wiring, sockets, breakers & overheating audit
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={THEME.colors.textSecondary} />
            </View>
          </AppCard>
        </TouchableOpacity>

        <TouchableOpacity activeOpacity={0.8} onPress={() => router.push('/fire-safety')}>
          <AppCard style={styles.auditCard}>
            <View style={styles.row}>
              <Ionicons name="bonfire-outline" size={26} color="#EA580C" />
              <View style={styles.info}>
                <Text style={styles.cardTitle}>Fire Safety Inspection</Text>
                <Text style={styles.cardSubtitle}>
                  12-point extinguisher, smoke detector & evacuation audit
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={THEME.colors.textSecondary} />
            </View>
          </AppCard>
        </TouchableOpacity>

        <TouchableOpacity activeOpacity={0.8} onPress={() => router.push('/child-safety')}>
          <AppCard style={styles.auditCard}>
            <View style={styles.row}>
              <Ionicons name="happy-outline" size={26} color={THEME.colors.success} />
              <View style={styles.info}>
                <Text style={styles.cardTitle}>Child Safety Inspection</Text>
                <Text style={styles.cardSubtitle}>
                  12-point childproofing, storage & furniture stability audit
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={THEME.colors.textSecondary} />
            </View>
          </AppCard>
        </TouchableOpacity>
      </ScreenContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },
  auditCard: {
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
  cardTitle: {
    fontSize: THEME.typography.sizes.md,
    fontWeight: THEME.typography.weights.semibold,
    color: THEME.colors.text,
  },
  cardSubtitle: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.textSecondary,
    marginTop: 2,
  },
});

export default AuditsScreen;
