import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ScreenContainer,
  AppHeader,
  AppCard,
  SectionHeader,
  AppInput,
  AppButton,
} from '../components';
import { useAuth } from '../context/AuthContext';
import { validateRequired } from '../utils/validation';
import { THEME } from '../constants/theme';

export function ProfileScreen() {
  const router = useRouter();
  const { user, household, updateProfile, logout } = useAuth();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSaveProfile() {
    const validationError = validateRequired(fullName, 'Full name');
    setError(validationError || '');
    if (validationError) return;

    setSaving(true);
    try {
      await updateProfile({ fullName: fullName.trim() });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.root}>
      <AppHeader
        title="Profile & Settings"
        subtitle="Account and household preferences"
      />
      <ScreenContainer>
        <SectionHeader
          title="User Profile"
          actionLabel={editing ? 'Cancel' : 'Edit'}
          onActionPress={() => {
            setFullName(user?.fullName || '');
            setError('');
            setEditing((prev) => !prev);
          }}
        />
        <AppCard>
          {editing ? (
            <View>
              <AppInput
                label="Full Name"
                value={fullName}
                onChangeText={setFullName}
                error={error}
                testID="profile-name-input"
              />
              <AppButton
                title="Save Profile"
                onPress={handleSaveProfile}
                loading={saving}
                testID="profile-save-btn"
              />
            </View>
          ) : (
            <View>
              <Text style={styles.itemTitle}>{user?.fullName || 'Guest User'}</Text>
              <Text style={styles.itemDetail}>{user?.email || 'Not signed in'}</Text>
            </View>
          )}
        </AppCard>

        <SectionHeader
          title="Household Profile"
          actionLabel="Edit"
          onActionPress={() => router.push('/(auth)/household-setup')}
        />
        <AppCard>
          <Text style={styles.itemTitle}>{household?.name || 'No Household Configured'}</Text>
          {household ? (
            <>
              <Text style={styles.itemDetail}>
                {household.type} • {household.memberCount} member(s)
              </Text>
              {household.address ? (
                <Text style={styles.itemDetail}>{household.address}</Text>
              ) : null}
            </>
          ) : null}
        </AppCard>

        <SectionHeader title="Emergency & Safety" />
        <AppButton
          title="Manage Emergency Contacts"
          variant="secondary"
          onPress={() => router.push('/emergency-contacts')}
        />

        <SectionHeader title="Application Info" />
        <AppCard>
          <Text style={styles.itemTitle}>HomeSafe Checklist</Text>
          <Text style={styles.itemDetail}>Version 1.0.0 • Android (Offline-First)</Text>
          <Text style={styles.itemDetail}>Department of CS • Mentor: Dr. T. DEEPA</Text>
        </AppCard>

        <AppButton
          title="Log Out"
          variant="danger"
          onPress={logout}
          style={styles.logoutBtn}
          testID="logout-btn"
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
  logoutBtn: {
    marginTop: THEME.spacing.sm,
  },
});

export default ProfileScreen;
