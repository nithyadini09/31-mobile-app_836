import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ScreenContainer, AppHeader, AppInput, AppButton, AppCard } from '../components';
import { useAuth } from '../context/AuthContext';
import { HOUSEHOLD_TYPES } from '../services/householdService';
import { validateRequired, validateMemberCount } from '../utils/validation';
import { THEME } from '../constants/theme';

export function HouseholdSetupScreen() {
  const { household, saveHouseholdProfile } = useAuth();

  const [name, setName] = useState(household?.name || '');
  const [address, setAddress] = useState(household?.address || '');
  const [type, setType] = useState(household?.type || HOUSEHOLD_TYPES[0]);
  const [memberCount, setMemberCount] = useState(
    household?.memberCount ? String(household.memberCount) : '1'
  );
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleSave() {
    const nextErrors = {
      name: validateRequired(name, 'Household name'),
      memberCount: validateMemberCount(memberCount),
    };
    setErrors(nextErrors);

    if (nextErrors.name || nextErrors.memberCount) return;

    setLoading(true);
    try {
      await saveHouseholdProfile({ name, address, type, memberCount });
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <AppHeader
        title="Household Setup"
        subtitle="Tell us about your home"
      />
      <ScreenContainer>
        <AppCard>
          <AppInput
            label="Household Name"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Sharma Residence"
            error={errors.name}
            testID="household-name"
          />
          <AppInput
            label="Address (Optional)"
            value={address}
            onChangeText={setAddress}
            placeholder="Street, City"
            testID="household-address"
          />

          <Text style={styles.label}>Household Type</Text>
          <View style={styles.chipGroup}>
            {HOUSEHOLD_TYPES.map((item) => {
              const selected = type === item;
              return (
                <TouchableOpacity
                  key={item}
                  onPress={() => setType(item)}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <AppInput
            label="Member Count"
            value={memberCount}
            onChangeText={setMemberCount}
            placeholder="e.g. 4"
            keyboardType="number-pad"
            error={errors.memberCount}
            testID="household-members"
          />

          <AppButton
            title="Save & Continue"
            onPress={handleSave}
            loading={loading}
            testID="household-submit"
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
  label: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: THEME.typography.weights.semibold,
    color: THEME.colors.text,
    marginBottom: THEME.spacing.xs,
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: THEME.spacing.xs,
    marginBottom: THEME.spacing.md,
  },
  chip: {
    paddingHorizontal: THEME.spacing.md,
    paddingVertical: THEME.spacing.xs + 2,
    borderRadius: THEME.radius.full,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.surface,
  },
  chipSelected: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },
  chipText: {
    fontSize: THEME.typography.sizes.sm,
    color: THEME.colors.text,
  },
  chipTextSelected: {
    color: THEME.colors.white,
    fontWeight: THEME.typography.weights.semibold,
  },
});

export default HouseholdSetupScreen;
