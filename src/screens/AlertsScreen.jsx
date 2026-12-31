import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Switch,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  AppHeader,
  AppCard,
  AppButton,
  AppInput,
  LoadingIndicator,
  EmptyState,
} from '../components';
import { useAuth } from '../context/AuthContext';
import {
  REMINDER_TYPES,
  RECURRENCE_OPTIONS,
  requestNotificationPermissions,
  getRemindersByHousehold,
  saveReminder,
  markReminderCompleted,
  deleteReminder,
  getNotificationHistory,
} from '../services/notificationService';
import { THEME } from '../constants/theme';

export function AlertsScreen() {
  const { user, household } = useAuth();
  const householdId = household?.id;
  const userId = user?.id;

  const [activeTab, setActiveTab] = useState('upcoming');
  const [upcoming, setUpcoming] = useState([]);
  const [overdue, setOverdue] = useState([]);
  const [history, setHistory] = useState([]);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [type, setType] = useState(REMINDER_TYPES[0]);
  const [dueDateStr, setDueDateStr] = useState('');
  const [recurrence, setRecurrence] = useState('None');
  const [enabled, setEnabled] = useState(true);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [remData, histData, perm] = await Promise.all([
        getRemindersByHousehold(householdId),
        getNotificationHistory(userId),
        requestNotificationPermissions(),
      ]);
      setUpcoming(remData.upcoming);
      setOverdue(remData.overdue);
      setHistory(histData);
      setPermissionGranted(perm);
    } finally {
      setLoading(false);
    }
  }, [householdId, userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreateModal() {
    setEditingId(null);
    setTitle('');
    setType(REMINDER_TYPES[0]);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 16).replace('T', ' ');
    setDueDateStr(tomorrow);
    setRecurrence('None');
    setEnabled(true);
    setFormError('');
    setModalVisible(true);
  }

  function openEditModal(rem) {
    setEditingId(rem.id);
    setTitle(rem.title);
    setType(REMINDER_TYPES[0]);
    setDueDateStr(new Date(rem.due_at).toISOString().slice(0, 16).replace('T', ' '));
    setRecurrence('None');
    setEnabled(true);
    setFormError('');
    setModalVisible(true);
  }

  async function handleSave() {
    if (!householdId) return;
    setFormError('');
    const parsedDate = new Date(dueDateStr.replace(' ', 'T'));
    if (Number.isNaN(parsedDate.getTime())) {
      setFormError('Please enter a valid date/time (YYYY-MM-DD HH:MM).');
      return;
    }

    setSaving(true);
    try {
      await saveReminder({
        id: editingId,
        householdId,
        userId,
        title,
        type,
        dueAt: parsedDate.toISOString(),
        recurrence,
        enabled,
      });
      setModalVisible(false);
      await loadData();
    } catch (err) {
      setFormError(err.message || 'Unable to save reminder.');
    } finally {
      setSaving(false);
    }
  }

  async function handleComplete(id) {
    await markReminderCompleted(id);
    await loadData();
  }

  async function handleDelete(id) {
    await deleteReminder(id);
    await loadData();
  }

  const displayedReminders = activeTab === 'overdue' ? overdue : upcoming;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <AppHeader
        title="Alerts & Reminders"
        subtitle="Scheduled inspections & notifications"
        rightElement={
          <TouchableOpacity onPress={openCreateModal}>
            <Ionicons name="add-circle" size={28} color={THEME.colors.secondary} />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <LoadingIndicator message="Loading reminders..." />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <AppCard style={styles.settingsCard}>
            <View style={styles.settingsRow}>
              <Ionicons
                name={permissionGranted ? 'notifications' : 'notifications-off-outline'}
                size={22}
                color={permissionGranted ? THEME.colors.success : THEME.colors.warning}
              />
              <View style={styles.settingsText}>
                <Text style={styles.settingsTitle}>
                  {permissionGranted ? 'Notifications Enabled' : 'Notification Permission Needed'}
                </Text>
                <Text style={styles.settingsSub}>
                  Local reminders are stored in SQLite. Full background/native notification features on Android require an EAS build rather than Expo Go.
                </Text>
              </View>
            </View>
          </AppCard>

          <View style={styles.tabRow}>
            {[
              { key: 'upcoming', label: `Upcoming (${upcoming.length})` },
              { key: 'overdue', label: `Overdue (${overdue.length})` },
              { key: 'history', label: `History (${history.length})` },
            ].map((t) => (
              <TouchableOpacity
                key={t.key}
                style={[styles.tabBtn, activeTab === t.key && styles.tabBtnActive]}
                onPress={() => setActiveTab(t.key)}
              >
                <Text style={[styles.tabText, activeTab === t.key && styles.tabTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === 'history' ? (
            history.length > 0 ? (
              history.map((item) => (
                <AppCard key={item.id} style={styles.card}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardMeta}>{item.message}</Text>
                  <Text style={styles.cardDate}>
                    {new Date(item.created_at).toLocaleString()}
                  </Text>
                </AppCard>
              ))
            ) : (
              <EmptyState
                icon="time-outline"
                title="No Notification History"
                description="Created and updated reminders will be logged here."
              />
            )
          ) : displayedReminders.length > 0 ? (
            displayedReminders.map((rem) => (
              <AppCard key={rem.id} style={styles.card}>
                <View style={styles.remHeader}>
                  <View style={styles.remInfo}>
                    <Text style={styles.cardTitle}>{rem.title}</Text>
                    <Text
                      style={[
                        styles.cardDate,
                        activeTab === 'overdue' && { color: THEME.colors.danger },
                      ]}
                    >
                      Due: {new Date(rem.due_at).toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.remActions}>
                    <TouchableOpacity onPress={() => handleComplete(rem.id)} style={styles.iconBtn}>
                      <Ionicons name="checkmark-circle-outline" size={22} color={THEME.colors.success} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => openEditModal(rem)} style={styles.iconBtn}>
                      <Ionicons name="create-outline" size={20} color={THEME.colors.secondary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDelete(rem.id)} style={styles.iconBtn}>
                      <Ionicons name="trash-outline" size={20} color={THEME.colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              </AppCard>
            ))
          ) : (
            <EmptyState
              icon="notifications-outline"
              title={`No ${activeTab === 'overdue' ? 'Overdue' : 'Upcoming'} Reminders`}
              description="Tap + to schedule a safety inspection reminder."
              action={<AppButton title="Create Reminder" onPress={openCreateModal} />}
            />
          )}
        </ScrollView>
      )}

      {/* Create / Edit Reminder Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit Reminder' : 'New Safety Reminder'}
              </Text>

              <AppInput
                label="Reminder Title"
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Monthly Smoke Detector Check"
              />

              <Text style={styles.fieldLabel}>Reminder Type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipStrip}>
                {REMINDER_TYPES.map((rt) => (
                  <TouchableOpacity
                    key={rt}
                    onPress={() => setType(rt)}
                    style={[styles.chip, type === rt && styles.chipSelected]}
                  >
                    <Text style={[styles.chipText, type === rt && styles.chipTextSelected]}>
                      {rt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <AppInput
                label="Due Date & Time (YYYY-MM-DD HH:MM)"
                value={dueDateStr}
                onChangeText={setDueDateStr}
                placeholder="2027-01-15 09:00"
              />

              <Text style={styles.fieldLabel}>Recurrence</Text>
              <View style={styles.recurrenceRow}>
                {RECURRENCE_OPTIONS.map((rec) => (
                  <TouchableOpacity
                    key={rec}
                    onPress={() => setRecurrence(rec)}
                    style={[styles.chip, recurrence === rec && styles.chipSelected]}
                  >
                    <Text style={[styles.chipText, recurrence === rec && styles.chipTextSelected]}>
                      {rec}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.fieldLabel}>Enable Local Notification</Text>
                <Switch value={enabled} onValueChange={setEnabled} />
              </View>

              {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

              <View style={styles.modalActions}>
                <AppButton
                  title="Cancel"
                  variant="outline"
                  onPress={() => setModalVisible(false)}
                  style={styles.modalBtn}
                />
                <AppButton
                  title="Save"
                  onPress={handleSave}
                  loading={saving}
                  style={styles.modalBtn}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.colors.background },
  content: { padding: THEME.spacing.md, paddingBottom: THEME.spacing.xl, gap: THEME.spacing.sm },
  settingsCard: { backgroundColor: THEME.colors.surface },
  settingsRow: { flexDirection: 'row', alignItems: 'center', gap: THEME.spacing.sm },
  settingsText: { flex: 1 },
  settingsTitle: { fontSize: THEME.typography.sizes.sm, fontWeight: THEME.typography.weights.bold, color: THEME.colors.text },
  settingsSub: { fontSize: 11, color: THEME.colors.textSecondary, marginTop: 2, lineHeight: 16 },
  tabRow: { flexDirection: 'row', gap: THEME.spacing.xs },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: THEME.radius.md, backgroundColor: THEME.colors.surface, borderWidth: 1, borderColor: THEME.colors.border, alignItems: 'center' },
  tabBtnActive: { backgroundColor: THEME.colors.primary, borderColor: THEME.colors.primary },
  tabText: { fontSize: THEME.typography.sizes.xs, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text },
  tabTextActive: { color: THEME.colors.white },
  card: { marginBottom: THEME.spacing.xs },
  remHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  remInfo: { flex: 1, marginRight: THEME.spacing.sm },
  cardTitle: { fontSize: THEME.typography.sizes.md, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text },
  cardMeta: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.textSecondary, marginTop: 2 },
  cardDate: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.textSecondary, marginTop: 4 },
  remActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { padding: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.6)', justifyContent: 'center', padding: THEME.spacing.md },
  modalScroll: { flexGrow: 1, justifyContent: 'center' },
  modalCard: { backgroundColor: THEME.colors.surface, borderRadius: THEME.radius.lg, padding: THEME.spacing.lg },
  modalTitle: { fontSize: THEME.typography.sizes.lg, fontWeight: THEME.typography.weights.bold, color: THEME.colors.primary, marginBottom: THEME.spacing.md },
  fieldLabel: { fontSize: THEME.typography.sizes.sm, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text, marginBottom: THEME.spacing.xs },
  chipStrip: { marginBottom: THEME.spacing.md },
  recurrenceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: THEME.spacing.xs, marginBottom: THEME.spacing.md },
  chip: { paddingHorizontal: THEME.spacing.sm, paddingVertical: 6, borderRadius: THEME.radius.full, borderWidth: 1, borderColor: THEME.colors.border, marginRight: THEME.spacing.xs },
  chipSelected: { backgroundColor: THEME.colors.primary, borderColor: THEME.colors.primary },
  chipText: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.text },
  chipTextSelected: { color: THEME.colors.white, fontWeight: THEME.typography.weights.semibold },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: THEME.spacing.md },
  errorText: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.danger, marginBottom: THEME.spacing.sm },
  modalActions: { flexDirection: 'row', gap: THEME.spacing.sm },
  modalBtn: { flex: 1 },
});

export default AlertsScreen;
