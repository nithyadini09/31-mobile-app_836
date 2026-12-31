import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  Switch,
  TouchableOpacity,
  Modal,
  Alert,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  ScreenContainer,
  AppHeader,
  AppCard,
  SectionHeader,
  AppInput,
  AppButton,
} from '../components';
import { useAuth } from '../context/AuthContext';
import { validateRequired, validateEmail } from '../utils/validation';
import {
  MEMBER_ROLES,
  getHouseholdMembers,
  addHouseholdMember,
  updateHouseholdMember,
  deleteHouseholdMember,
} from '../services/memberService';
import {
  DEFAULT_PREFERENCES,
  getPreferences,
  savePreferences,
  exportHouseholdBackup,
  pickAndRestoreBackup,
} from '../services/settingsService';
import { THEME } from '../constants/theme';

export function ProfileScreen() {
  const router = useRouter();
  const { user, household, updateProfile, logout } = useAuth();
  const householdId = household?.id;

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [members, setMembers] = useState([]);
  const [prefs, setPrefs] = useState(DEFAULT_PREFERENCES);

  // Member modal
  const [memberModal, setMemberModal] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState(null);
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('Member');
  const [memberContact, setMemberContact] = useState('');

  const loadData = useCallback(async () => {
    const [mList, pData] = await Promise.all([
      getHouseholdMembers(householdId),
      getPreferences(),
    ]);
    setMembers(mList);
    setPrefs(pData);
  }, [householdId]);

  useEffect(() => {
    let active = true;
    async function init() {
      const [mList, pData] = await Promise.all([
        getHouseholdMembers(householdId),
        getPreferences(),
      ]);
      if (active) {
        setMembers(mList);
        setPrefs(pData);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [householdId]);

  async function handleSaveProfile() {
    const nameErr = validateRequired(fullName, 'Full name');
    const emailErr = validateEmail(email);
    setError(nameErr || emailErr || '');
    if (nameErr || emailErr) return;

    setSaving(true);
    try {
      await updateProfile({ fullName: fullName.trim() });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function handlePrefChange(key, value) {
    const updated = await savePreferences({ [key]: value });
    setPrefs(updated);
  }

  function openAddMember() {
    setEditingMemberId(null);
    setMemberName('');
    setMemberRole('Member');
    setMemberContact('');
    setMemberModal(true);
  }

  function openEditMember(m) {
    setEditingMemberId(m.id);
    setMemberName(m.name);
    setMemberRole(m.role || 'Member');
    setMemberContact(m.age_group || '');
    setMemberModal(true);
  }

  async function handleSaveMember() {
    if (!householdId || !memberName.trim()) return;
    if (editingMemberId) {
      await updateHouseholdMember(editingMemberId, {
        name: memberName,
        role: memberRole,
        contact: memberContact,
      });
    } else {
      await addHouseholdMember({
        householdId,
        name: memberName,
        role: memberRole,
        contact: memberContact,
      });
    }
    setMemberModal(false);
    await loadData();
  }

  async function handleDeleteMember(id) {
    await deleteHouseholdMember(id);
    await loadData();
  }

  async function handleExportBackup() {
    try {
      await exportHouseholdBackup(householdId);
    } catch (err) {
      Alert.alert('Export Failed', err.message || 'Unable to export backup.');
    }
  }

  function handleRestoreBackup() {
    Alert.alert(
      'Restore Backup',
      'Restoring a backup will merge or overwrite matching household members and inspection records. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: async () => {
            try {
              const res = await pickAndRestoreBackup(householdId);
              if (res.restored) {
                Alert.alert(
                  'Restore Complete',
                  `Restored ${res.membersCount} member(s) and ${res.inspectionsCount} inspection(s).`
                );
                await loadData();
              }
            } catch (err) {
              Alert.alert('Restore Failed', err.message || 'Invalid backup file.');
            }
          },
        },
      ]
    );
  }

  return (
    <View style={styles.root}>
      <AppHeader
        title="Profile & Settings"
        subtitle="Account, household, preferences & backup"
      />
      <ScreenContainer>
        <SectionHeader
          title="User Profile"
          actionLabel={editing ? 'Cancel' : 'Edit'}
          onActionPress={() => {
            setFullName(user?.fullName || '');
            setEmail(user?.email || '');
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
              <AppInput
                label="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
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

        <SectionHeader
          title={`Household Members (${members.length})`}
          actionLabel="+ Add"
          onActionPress={openAddMember}
        />
        {members.length > 0 ? (
          members.map((m) => (
            <AppCard key={m.id} style={styles.memberCard}>
              <View style={styles.memberRow}>
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{m.name}</Text>
                  <Text style={styles.itemDetail}>
                    {m.role} {m.age_group ? `• ${m.age_group}` : ''}
                  </Text>
                </View>
                <View style={styles.memberActions}>
                  <TouchableOpacity onPress={() => openEditMember(m)}>
                    <Ionicons name="create-outline" size={20} color={THEME.colors.secondary} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteMember(m.id)}>
                    <Ionicons name="trash-outline" size={20} color={THEME.colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            </AppCard>
          ))
        ) : (
          <AppCard>
            <Text style={styles.itemDetail}>No household members added yet.</Text>
          </AppCard>
        )}

        <SectionHeader title="Settings & Preferences" />
        <AppCard>
          <View style={styles.prefRow}>
            <Text style={styles.prefLabel}>Enable Notifications</Text>
            <Switch
              value={prefs.notificationsEnabled}
              onValueChange={(v) => handlePrefChange('notificationsEnabled', v)}
            />
          </View>
          <View style={styles.prefRow}>
            <Text style={styles.prefLabel}>Enable Inspection Reminders</Text>
            <Switch
              value={prefs.remindersEnabled}
              onValueChange={(v) => handlePrefChange('remindersEnabled', v)}
            />
          </View>
          <View style={styles.prefRow}>
            <Text style={styles.prefLabel}>Theme: {prefs.themePreference}</Text>
            <TouchableOpacity
              onPress={() =>
                handlePrefChange(
                  'themePreference',
                  prefs.themePreference === 'Light' ? 'System' : 'Light'
                )
              }
            >
              <Text style={styles.linkText}>Switch</Text>
            </TouchableOpacity>
          </View>
        </AppCard>

        <SectionHeader title="Data Management & Backup" />
        <AppCard>
          <Text style={styles.itemDetail}>
            All data is stored locally on this device in SQLite. Backups exclude password hashes.
          </Text>
          <View style={styles.backupRow}>
            <AppButton
              title="Export Backup"
              variant="secondary"
              onPress={handleExportBackup}
              style={styles.backupBtn}
            />
            <AppButton
              title="Restore Backup"
              variant="outline"
              onPress={handleRestoreBackup}
              style={styles.backupBtn}
            />
          </View>
        </AppCard>

        <SectionHeader title="Emergency & Support" />
        <AppButton
          title="Manage Emergency Contacts"
          variant="secondary"
          onPress={() => router.push('/emergency-contacts')}
        />

        <SectionHeader title="About & Privacy" />
        <AppCard>
          <Text style={styles.itemTitle}>HomeSafe Checklist</Text>
          <Text style={styles.itemDetail}>Version 1.0.0 • Android (Offline-First)</Text>
          <Text style={styles.itemDetail}>Department of CS • Mentor: Dr. T. DEEPA</Text>
          <Text style={styles.itemDetail}>
            Privacy: Data stays on-device; no cloud sync or external tracking.
          </Text>
        </AppCard>

        <AppButton
          title="Log Out"
          variant="danger"
          onPress={logout}
          style={styles.logoutBtn}
          testID="logout-btn"
        />
      </ScreenContainer>

      {/* Add / Edit Member Modal */}
      <Modal visible={memberModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingMemberId ? 'Edit Household Member' : 'Add Household Member'}
            </Text>
            <AppInput
              label="Member Name"
              value={memberName}
              onChangeText={setMemberName}
              placeholder="e.g. Aarav Sharma"
            />
            <AppInput
              label="Contact / Notes"
              value={memberContact}
              onChangeText={setMemberContact}
              placeholder="Phone or relation"
            />
            <Text style={styles.prefLabel}>Role</Text>
            <View style={styles.roleRow}>
              {MEMBER_ROLES.map((r) => (
                <TouchableOpacity
                  key={r}
                  onPress={() => setMemberRole(r)}
                  style={[styles.chip, memberRole === r && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, memberRole === r && styles.chipTextSelected]}>
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.backupRow}>
              <AppButton
                title="Cancel"
                variant="outline"
                onPress={() => setMemberModal(false)}
                style={styles.backupBtn}
              />
              <AppButton
                title="Save"
                onPress={handleSaveMember}
                style={styles.backupBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.colors.background },
  itemTitle: { fontSize: THEME.typography.sizes.lg, fontWeight: THEME.typography.weights.bold, color: THEME.colors.primary, marginBottom: THEME.spacing.xs },
  itemDetail: { fontSize: THEME.typography.sizes.sm, color: THEME.colors.textSecondary, marginTop: 2 },
  memberCard: { marginBottom: THEME.spacing.xs },
  memberRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  memberInfo: { flex: 1 },
  memberName: { fontSize: THEME.typography.sizes.md, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text },
  memberActions: { flexDirection: 'row', gap: 12 },
  prefRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  prefLabel: { fontSize: THEME.typography.sizes.sm, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text },
  linkText: { fontSize: THEME.typography.sizes.sm, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.secondary },
  backupRow: { flexDirection: 'row', gap: THEME.spacing.sm, marginTop: THEME.spacing.md },
  backupBtn: { flex: 1 },
  logoutBtn: { marginTop: THEME.spacing.sm },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.6)', justifyContent: 'center', padding: THEME.spacing.md },
  modalCard: { backgroundColor: THEME.colors.surface, borderRadius: THEME.radius.lg, padding: THEME.spacing.lg },
  modalTitle: { fontSize: THEME.typography.sizes.lg, fontWeight: THEME.typography.weights.bold, color: THEME.colors.primary, marginBottom: THEME.spacing.md },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: THEME.spacing.xs, marginTop: THEME.spacing.xs, marginBottom: THEME.spacing.md },
  chip: { paddingHorizontal: THEME.spacing.md, paddingVertical: 6, borderRadius: THEME.radius.full, borderWidth: 1, borderColor: THEME.colors.border },
  chipSelected: { backgroundColor: THEME.colors.primary, borderColor: THEME.colors.primary },
  chipText: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.text },
  chipTextSelected: { color: THEME.colors.white, fontWeight: THEME.typography.weights.semibold },
});

export default ProfileScreen;
