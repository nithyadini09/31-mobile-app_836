import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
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
  DEFAULT_INDIAN_EMERGENCY_NUMBERS,
  CONTACT_CATEGORIES,
  getEmergencyContacts,
  createEmergencyContact,
  updateEmergencyContact,
  deleteEmergencyContact,
  toggleFavouriteContact,
  openPhoneDialer,
} from '../services/emergencyContactService';
import { THEME } from '../constants/theme';

function parseRelation(relation = '') {
  const [cat, ...rest] = relation.split('|');
  return {
    category: (cat || 'Other').trim(),
    notes: rest.join('|').trim(),
  };
}

export function EmergencyContactsScreen() {
  const router = useRouter();
  const { household } = useAuth();
  const householdId = household?.id;

  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [onlyFavourites, setOnlyFavourites] = useState(false);

  // Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CONTACT_CATEGORIES[0]);
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [isFavourite, setIsFavourite] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadContacts = useCallback(async () => {
    try {
      const list = await getEmergencyContacts(householdId);
      setContacts(list);
    } finally {
      setLoading(false);
    }
  }, [householdId]);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  const filteredContacts = useMemo(() => {
    return contacts.filter((c) => {
      const parsed = parseRelation(c.relation);
      const matchesSearch =
        !search.trim() ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.phone.includes(search.trim());
      const matchesCategory =
        filterCategory === 'All' || parsed.category === filterCategory;
      const matchesFav = !onlyFavourites || Boolean(c.is_primary);
      return matchesSearch && matchesCategory && matchesFav;
    });
  }, [contacts, search, filterCategory, onlyFavourites]);

  async function handleDial(number) {
    try {
      await openPhoneDialer(number);
    } catch (err) {
      Alert.alert('Dialer Unavailable', err.message || 'Cannot open phone dialer.');
    }
  }

  function openAddModal() {
    setEditingId(null);
    setName('');
    setCategory(CONTACT_CATEGORIES[0]);
    setPhone('');
    setNotes('');
    setIsFavourite(false);
    setFormError('');
    setModalVisible(true);
  }

  function openEditModal(contact) {
    const parsed = parseRelation(contact.relation);
    setEditingId(contact.id);
    setName(contact.name);
    setCategory(parsed.category);
    setPhone(contact.phone);
    setNotes(parsed.notes);
    setIsFavourite(Boolean(contact.is_primary));
    setFormError('');
    setModalVisible(true);
  }

  async function handleSave() {
    if (!householdId) return;
    setFormError('');
    setSaving(true);
    try {
      if (editingId) {
        await updateEmergencyContact(editingId, {
          name,
          category,
          phone,
          notes,
          isFavourite,
        });
      } else {
        await createEmergencyContact({
          householdId,
          name,
          category,
          phone,
          notes,
          isFavourite,
        });
      }
      setModalVisible(false);
      await loadContacts();
    } catch (err) {
      setFormError(err.message || 'Unable to save contact.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    await deleteEmergencyContact(id);
    await loadContacts();
  }

  async function handleToggleFav(contact) {
    await toggleFavouriteContact(contact.id, contact.is_primary);
    await loadContacts();
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <AppHeader
        title="Emergency Contacts"
        subtitle="Quick dial & household contacts"
        rightElement={
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="close" size={24} color={THEME.colors.primary} />
          </TouchableOpacity>
        }
      />

      {loading ? (
        <LoadingIndicator message="Loading emergency contacts..." />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <SectionHeader title="India-Specific Default Emergency Numbers" />
          <View style={styles.defaultGrid}>
            {DEFAULT_INDIAN_EMERGENCY_NUMBERS.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.defaultTouch}
                activeOpacity={0.8}
                onPress={() => handleDial(item.phone)}
              >
                <AppCard style={styles.defaultCard}>
                  <Ionicons name={item.icon} size={24} color={THEME.colors.danger} />
                  <Text style={styles.defaultPhone}>{item.phone}</Text>
                  <Text style={styles.defaultName} numberOfLines={2}>
                    {item.name}
                  </Text>
                </AppCard>
              </TouchableOpacity>
            ))}
          </View>

          <SectionHeader
            title="Custom Household Contacts"
            actionLabel="+ Add Contact"
            onActionPress={openAddModal}
          />

          <AppInput
            placeholder="Search by name or phone..."
            value={search}
            onChangeText={setSearch}
          />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterStrip}>
            <TouchableOpacity
              style={[styles.chip, onlyFavourites && styles.chipSelected]}
              onPress={() => setOnlyFavourites((p) => !p)}
            >
              <Text style={[styles.chipText, onlyFavourites && styles.chipTextSelected]}>
                ★ Favourites
              </Text>
            </TouchableOpacity>
            {['All', ...CONTACT_CATEGORIES].map((cat) => {
              const active = filterCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, active && styles.chipSelected]}
                  onPress={() => setFilterCategory(cat)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextSelected]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {filteredContacts.length > 0 ? (
            filteredContacts.map((contact) => {
              const parsed = parseRelation(contact.relation);
              return (
                <AppCard key={contact.id} style={styles.contactCard}>
                  <View style={styles.contactRow}>
                    <View style={styles.contactInfo}>
                      <Text style={styles.contactName}>{contact.name}</Text>
                      <Text style={styles.contactMeta}>
                        {parsed.category} • {contact.phone}
                      </Text>
                      {parsed.notes ? (
                        <Text style={styles.contactNotes}>{parsed.notes}</Text>
                      ) : null}
                    </View>
                    <View style={styles.contactActions}>
                      <TouchableOpacity onPress={() => handleDial(contact.phone)} style={styles.dialBtn}>
                        <Ionicons name="call" size={18} color={THEME.colors.white} />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleToggleFav(contact)} style={styles.iconAction}>
                        <Ionicons
                          name={contact.is_primary ? 'star' : 'star-outline'}
                          size={20}
                          color={THEME.colors.warning}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => openEditModal(contact)} style={styles.iconAction}>
                        <Ionicons name="create-outline" size={20} color={THEME.colors.secondary} />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDelete(contact.id)} style={styles.iconAction}>
                        <Ionicons name="trash-outline" size={20} color={THEME.colors.danger} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </AppCard>
              );
            })
          ) : (
            <EmptyState
              icon="people-outline"
              title="No Matching Contacts"
              description="Add family members, neighbours, doctors, or service providers."
              action={<AppButton title="Add Contact" onPress={openAddModal} />}
            />
          )}
        </ScrollView>
      )}

      {/* Add / Edit Contact Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalScroll}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit Emergency Contact' : 'Add Emergency Contact'}
              </Text>

              <AppInput
                label="Contact Name"
                value={name}
                onChangeText={setName}
                placeholder="e.g. Dr. Mehta"
              />
              <AppInput
                label="Phone Number"
                value={phone}
                onChangeText={setPhone}
                placeholder="e.g. +919876543210"
                keyboardType="phone-pad"
              />

              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.catGroup}>
                {CONTACT_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={[styles.chip, active && styles.chipSelected]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextSelected]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <AppInput
                label="Notes (Optional)"
                value={notes}
                onChangeText={setNotes}
                placeholder="e.g. Family physician, 24/7"
              />

              <TouchableOpacity
                style={styles.favToggle}
                onPress={() => setIsFavourite((p) => !p)}
              >
                <Ionicons
                  name={isFavourite ? 'star' : 'star-outline'}
                  size={20}
                  color={THEME.colors.warning}
                />
                <Text style={styles.favToggleText}>Mark as Favourite Contact</Text>
              </TouchableOpacity>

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
  defaultGrid: { flexDirection: 'row', gap: THEME.spacing.sm, marginBottom: THEME.spacing.sm },
  defaultTouch: { flex: 1 },
  defaultCard: { alignItems: 'center', paddingVertical: THEME.spacing.md, borderColor: '#FECACA', backgroundColor: '#FEF2F2' },
  defaultPhone: { fontSize: THEME.typography.sizes.xl, fontWeight: THEME.typography.weights.bold, color: THEME.colors.danger, marginTop: 4 },
  defaultName: { fontSize: 11, color: THEME.colors.text, textAlign: 'center', marginTop: 2 },
  filterStrip: { marginBottom: THEME.spacing.sm },
  chip: { paddingHorizontal: THEME.spacing.md, paddingVertical: 6, borderRadius: THEME.radius.full, borderWidth: 1, borderColor: THEME.colors.border, backgroundColor: THEME.colors.surface, marginRight: THEME.spacing.xs },
  chipSelected: { backgroundColor: THEME.colors.primary, borderColor: THEME.colors.primary },
  chipText: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.text },
  chipTextSelected: { color: THEME.colors.white, fontWeight: THEME.typography.weights.semibold },
  contactCard: { marginBottom: THEME.spacing.xs },
  contactRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  contactInfo: { flex: 1, marginRight: THEME.spacing.sm },
  contactName: { fontSize: THEME.typography.sizes.md, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text },
  contactMeta: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.textSecondary, marginTop: 2 },
  contactNotes: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.primary, marginTop: 2 },
  contactActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dialBtn: { backgroundColor: THEME.colors.success, padding: 8, borderRadius: THEME.radius.full },
  iconAction: { padding: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.6)', justifyContent: 'center', padding: THEME.spacing.md },
  modalScroll: { flexGrow: 1, justifyContent: 'center' },
  modalCard: { backgroundColor: THEME.colors.surface, borderRadius: THEME.radius.lg, padding: THEME.spacing.lg },
  modalTitle: { fontSize: THEME.typography.sizes.lg, fontWeight: THEME.typography.weights.bold, color: THEME.colors.primary, marginBottom: THEME.spacing.md },
  fieldLabel: { fontSize: THEME.typography.sizes.sm, fontWeight: THEME.typography.weights.semibold, color: THEME.colors.text, marginBottom: THEME.spacing.xs },
  catGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: THEME.spacing.xs, marginBottom: THEME.spacing.md },
  favToggle: { flexDirection: 'row', alignItems: 'center', gap: THEME.spacing.xs, marginBottom: THEME.spacing.md },
  favToggleText: { fontSize: THEME.typography.sizes.sm, color: THEME.colors.text },
  errorText: { fontSize: THEME.typography.sizes.xs, color: THEME.colors.danger, marginBottom: THEME.spacing.sm },
  modalActions: { flexDirection: 'row', gap: THEME.spacing.sm },
  modalBtn: { flex: 1 },
});

export default EmergencyContactsScreen;
