import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppHeader,
  AppCard,
  AppButton,
  AppInput,
  SectionHeader,
  LoadingIndicator,
  EmptyState,
} from '../components';
import { useAuth } from '../context/AuthContext';
import {
  getChildSafetyChecklist,
  saveChildInspection,
  getChildInspectionHistory,
  CHILD_STATUSES,
} from '../services/childSafetyService';
import { THEME } from '../constants/theme';

function getStatusColor(status) {
  const found = CHILD_STATUSES.find((s) => s.key === status);
  return found ? found.color : THEME.colors.textSecondary;
}

export function ChildSafetyScreen() {
  const router = useRouter();
  const { user, household } = useAuth();
  const householdId = household?.id;
  const userId = user?.id;

  const [checklist, setChecklist] = useState([]);
  const [completionPercent, setCompletionPercent] = useState(0);
  const [unresolvedHazards, setUnresolvedHazards] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showHazardModal, setShowHazardModal] = useState(false);

  const [selectedItem, setSelectedItem] = useState(null);
  const [status, setStatus] = useState('Not Inspected');
  const [notes, setNotes] = useState('');
  const [correctiveAction, setCorrectiveAction] = useState('');
  const [inspectedAt, setInspectedAt] = useState('');
  const [nextInspectionAt, setNextInspectionAt] = useState('');
  const [photoUri, setPhotoUri] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [data, hist] = await Promise.all([
        getChildSafetyChecklist(householdId),
        getChildInspectionHistory(householdId),
      ]);
      setChecklist(data.items);
      setCompletionPercent(data.completionPercent);
      setUnresolvedHazards(data.unresolvedHazards);
      setHistory(hist);
    } finally {
      setLoading(false);
    }
  }, [householdId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openEditor(item) {
    const existing = item.latestInspection;
    setSelectedItem(item);
    setStatus(existing?.status || 'Not Inspected');
    setNotes(existing?.notes || '');
    setCorrectiveAction('');
    setInspectedAt(
      existing?.inspected_at
        ? existing.inspected_at.slice(0, 10)
        : new Date().toISOString().slice(0, 10)
    );
    setNextInspectionAt('');
    setPhotoUri('');
  }

  async function handleSave() {
    if (!selectedItem || !householdId || !userId) return;
    setSaving(true);
    try {
      await saveChildInspection({
        existingRecordId: selectedItem.latestInspection?.id || null,
        householdId,
        checklistItemId: selectedItem.id,
        inspectorId: userId,
        status,
        notes,
        correctiveAction,
        inspectedAt: inspectedAt ? new Date(inspectedAt).toISOString() : undefined,
        nextInspectionAt: nextInspectionAt
          ? new Date(nextInspectionAt).toISOString()
          : undefined,
        photoUri: photoUri || null,
      });

      const isUnsafe = status === 'Failed' || status === 'Needs Attention';
      setSelectedItem(null);
      await loadData();

      if (isUnsafe) {
        setShowHazardModal(true);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <AppHeader
        title="Child Safety Inspection"
        subtitle="12-point childproofing & safe storage audit"
        rightElement={
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="close" size={24} color={THEME.colors.primary} />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <LoadingIndicator message="Loading Child Safety checklist..." />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <AppCard style={styles.guidanceBanner}>
            <View style={styles.warnRow}>
              <Ionicons name="happy-outline" size={24} color={THEME.colors.success} />
              <View style={styles.warnTextWrap}>
                <Text style={styles.warnBannerTitle}>Safe Storage & Prevention</Text>
                <Text style={styles.warnBannerSub}>
                  Keep medicines, chemicals, and sharp objects locked away. Anchor heavy furniture.
                </Text>
              </View>
            </View>
          </AppCard>

          <AppCard>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>Category Completion</Text>
              <Text style={styles.progressPct}>{completionPercent}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${completionPercent}%` }]} />
            </View>
            {unresolvedHazards.length > 0 ? (
              <Text style={styles.hazardCount}>
                {unresolvedHazards.length} unresolved hazard(s) require attention
              </Text>
            ) : null}
          </AppCard>

          <SectionHeader title="Inspection Checklist (12 Items)" />
          {checklist.map((item, index) => {
            const currentStatus = item.latestInspection?.status || 'Not Inspected';
            const badgeColor = getStatusColor(currentStatus);
            return (
              <TouchableOpacity key={item.id} activeOpacity={0.8} onPress={() => openEditor(item)}>
                <AppCard style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <Text style={styles.itemTitle}>
                      {index + 1}. {item.title}
                    </Text>
                    <View style={[styles.badge, { backgroundColor: badgeColor }]}>
                      <Text style={styles.badgeText}>{currentStatus}</Text>
                    </View>
                  </View>
                  <Text style={styles.itemDesc}>{item.description}</Text>
                </AppCard>
              </TouchableOpacity>
            );
          })}

          <SectionHeader title="Inspection History" />
          {history.length > 0 ? (
            history.slice(0, 10).map((rec) => (
              <AppCard key={rec.id} style={styles.historyCard}>
                <Text style={styles.historyTitle}>
                  {rec.item_title || 'Child Safety Item'} • {rec.status}
                </Text>
                <Text style={styles.historyMeta}>
                  {new Date(rec.inspected_at).toLocaleDateString()}
                  {rec.notes ? ` — ${rec.notes}` : ''}
                </Text>
              </AppCard>
            ))
          ) : (
            <EmptyState
              icon="time-outline"
              title="No Child Safety History"
              description="Tap any checklist item above to record your first inspection."
            />
          )}
        </ScrollView>
      )}

      {/* Item Editor Modal */}
      <Modal visible={Boolean(selectedItem)} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{selectedItem?.title}</Text>

              <Text style={styles.fieldLabel}>Status</Text>
              <View style={styles.statusGroup}>
                {CHILD_STATUSES.map((s) => {
                  const active = status === s.key;
                  return (
                    <TouchableOpacity
                      key={s.key}
                      onPress={() => setStatus(s.key)}
                      style={[
                        styles.statusChip,
                        active && { backgroundColor: s.color, borderColor: s.color },
                      ]}
                    >
                      <Text style={[styles.statusChipText, active && { color: '#FFF' }]}>
                        {s.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <AppInput
                label="Inspection Date (YYYY-MM-DD)"
                value={inspectedAt}
                onChangeText={setInspectedAt}
                placeholder="2026-12-31"
              />
              <AppInput
                label="Next Inspection Date (Optional, YYYY-MM-DD)"
                value={nextInspectionAt}
                onChangeText={setNextInspectionAt}
                placeholder="2027-01-31"
              />
              <AppInput
                label="Inspection Notes"
                value={notes}
                onChangeText={setNotes}
                placeholder="Add observations"
              />
              <AppInput
                label="Corrective Action Notes (Optional)"
                value={correctiveAction}
                onChangeText={setCorrectiveAction}
                placeholder="e.g. Installed cabinet safety latch"
              />

              <TouchableOpacity
                style={styles.photoStub}
                onPress={() => setPhotoUri('pending://photo-module-attachment')}
              >
                <Ionicons name="camera-outline" size={20} color={THEME.colors.secondary} />
                <Text style={styles.photoStubText}>
                  {photoUri ? 'Photo Evidence Attached (Ready)' : 'Attach Photo Evidence (Photo Module)'}
                </Text>
              </TouchableOpacity>

              <View style={styles.modalActions}>
                <AppButton
                  title="Cancel"
                  variant="outline"
                  onPress={() => setSelectedItem(null)}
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

      {/* Child Safety Hazard Warning Modal */}
      <Modal visible={showHazardModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, styles.warningModal]}>
            <Ionicons name="warning" size={40} color={THEME.colors.warning} style={styles.warnIcon} />
            <Text style={styles.warnTitle}>CHILD SAFETY HAZARD DETECTED</Text>
            <Text style={styles.warnStep}>• Restrict child access to the affected area immediately.</Text>
            <Text style={styles.warnStep}>• Move medicines, chemicals, and sharp items to locked high storage.</Text>
            <Text style={styles.warnStep}>• Securely anchor unstable furniture and install safety latches.</Text>
            <AppButton
              title="I Understand"
              variant="secondary"
              onPress={() => setShowHazardModal(false)}
              style={styles.warnBtn}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.colors.background },
  content: { padding: THEME.spacing.md, paddingBottom: THEME.spacing.xl, gap: THEME.spacing.md },
  guidanceBanner: { borderColor: THEME.colors.success, backgroundColor: '#F0FDF4' },
  warnRow: { flexDirection: 'row', alignItems: 'center', gap: THEME.spacing.sm },
  warnTextWrap: { flex: 1 },
  warnBannerTitle: { fontSize: THEME.typography.sizes.md, fontWeight: THEME.typography.weights.bold, color: THEME.colors.primary },
  warnBannerSub: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.textSecondary, marginTop: 2 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: THEME.spacing.xs },
  progressTitle: { fontSize: THEME.typography.sizes.md, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text },
  progressPct: { fontSize: THEME.typography.sizes.md, fontWeight: THEME.typography.weights.bold, color: THEME.colors.primary },
  progressTrack: { height: 8, backgroundColor: THEME.colors.muted, borderRadius: THEME.radius.full, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: THEME.colors.success },
  hazardCount: { marginTop: THEME.spacing.xs, fontSize: THEME.typography.sizes.xs, color: THEME.colors.danger, fontWeight: THEME.typography.weights.semibold },
  itemCard: { marginBottom: THEME.spacing.xs },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: THEME.spacing.sm },
  itemTitle: { flex: 1, fontSize: THEME.typography.sizes.md, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text },
  badge: { paddingHorizontal: THEME.spacing.sm, paddingVertical: 3, borderRadius: THEME.radius.full },
  badgeText: { fontSize: 11, fontWeight: THEME.typography.weights.bold, color: THEME.colors.white },
  itemDesc: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.textSecondary, marginTop: THEME.spacing.xs },
  historyCard: { marginBottom: THEME.spacing.xs },
  historyTitle: { fontSize: THEME.typography.sizes.sm, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text },
  historyMeta: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.textSecondary, marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.6)', justifyContent: 'center', padding: THEME.spacing.md },
  modalScroll: { flexGrow: 1, justifyContent: 'center' },
  modalCard: { backgroundColor: THEME.colors.surface, borderRadius: THEME.radius.lg, padding: THEME.spacing.lg },
  modalTitle: { fontSize: THEME.typography.sizes.lg, fontWeight: THEME.typography.weights.bold, color: THEME.colors.primary, marginBottom: THEME.spacing.md },
  fieldLabel: { fontSize: THEME.typography.sizes.sm, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text, marginBottom: THEME.spacing.xs },
  statusGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: THEME.spacing.xs, marginBottom: THEME.spacing.md },
  statusChip: { paddingHorizontal: THEME.spacing.sm, paddingVertical: 6, borderRadius: THEME.radius.full, borderWidth: 1, borderColor: THEME.colors.border },
  statusChipText: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.text },
  photoStub: { flexDirection: 'row', alignItems: 'center', gap: THEME.spacing.sm, padding: THEME.spacing.sm, borderRadius: THEME.radius.md, backgroundColor: THEME.colors.muted, marginBottom: THEME.spacing.md },
  photoStubText: { fontSize: THEME.typography.sizes.sm, color: THEME.colors.secondary, fontWeight: THEME.typography.weights.semibold },
  modalActions: { flexDirection: 'row', gap: THEME.spacing.sm },
  modalBtn: { flex: 1 },
  warningModal: { borderWidth: 2, borderColor: THEME.colors.warning },
  warnIcon: { alignSelf: 'center', marginBottom: THEME.spacing.sm },
  warnTitle: { fontSize: THEME.typography.sizes.lg, fontWeight: THEME.typography.weights.bold, color: THEME.colors.primary, textAlign: 'center', marginBottom: THEME.spacing.md },
  warnStep: { fontSize: THEME.typography.sizes.md, color: THEME.colors.text, marginBottom: THEME.spacing.xs, lineHeight: 22 },
  warnBtn: { marginTop: THEME.spacing.md },
});

export default ChildSafetyScreen;
