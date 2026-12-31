import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  Modal,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  capturePhotoFromCamera,
  pickPhotosFromGallery,
} from '../services/photoEvidenceService';
import { THEME } from '../constants/theme';

export function PhotoEvidencePicker({ photos = [], onChange }) {
  const [error, setError] = useState('');
  const [previewUri, setPreviewUri] = useState(null);

  async function handleCamera() {
    setError('');
    try {
      const uri = await capturePhotoFromCamera();
      if (uri) {
        onChange([...photos, uri]);
      }
    } catch (err) {
      setError(err.message || 'Unable to capture photo.');
    }
  }

  async function handleGallery() {
    setError('');
    try {
      const uris = await pickPhotosFromGallery(true);
      if (uris.length > 0) {
        onChange([...photos, ...uris]);
      }
    } catch (err) {
      setError(err.message || 'Unable to select photos.');
    }
  }

  async function handleReplace(index) {
    setError('');
    try {
      const uris = await pickPhotosFromGallery(false);
      if (uris.length > 0) {
        const next = [...photos];
        next[index] = uris[0];
        onChange(next);
      }
    } catch (err) {
      setError(err.message || 'Unable to replace photo.');
    }
  }

  function handleDelete(index) {
    const next = photos.filter((_, i) => i !== index);
    onChange(next);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Photo Evidence ({photos.length})</Text>

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.pickBtn} onPress={handleCamera}>
          <Ionicons name="camera-outline" size={18} color={THEME.colors.secondary} />
          <Text style={styles.pickBtnText}>Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.pickBtn} onPress={handleGallery}>
          <Ionicons name="images-outline" size={18} color={THEME.colors.secondary} />
          <Text style={styles.pickBtnText}>Gallery</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {photos.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip}>
          {photos.map((uri, idx) => (
            <View key={`${uri}-${idx}`} style={styles.thumbWrap}>
              <TouchableOpacity onPress={() => setPreviewUri(uri)}>
                <Image source={{ uri }} style={styles.thumb} />
              </TouchableOpacity>
              <View style={styles.thumbActions}>
                <TouchableOpacity onPress={() => handleReplace(idx)} style={styles.iconBtn}>
                  <Ionicons name="refresh-outline" size={14} color={THEME.colors.white} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleDelete(idx)}
                  style={[styles.iconBtn, { backgroundColor: THEME.colors.danger }]}
                >
                  <Ionicons name="trash-outline" size={14} color={THEME.colors.white} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      ) : null}

      <Modal visible={Boolean(previewUri)} transparent animationType="fade">
        <View style={styles.previewOverlay}>
          <TouchableOpacity style={styles.closePreview} onPress={() => setPreviewUri(null)}>
            <Ionicons name="close-circle" size={34} color={THEME.colors.white} />
          </TouchableOpacity>
          {previewUri ? (
            <Image source={{ uri: previewUri }} style={styles.fullImage} resizeMode="contain" />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: THEME.spacing.md },
  label: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: THEME.typography.weights.semibold,
    color: THEME.colors.text,
    marginBottom: THEME.spacing.xs,
  },
  buttonRow: { flexDirection: 'row', gap: THEME.spacing.sm },
  pickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: THEME.spacing.xs,
    paddingVertical: 10,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.colors.muted,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  pickBtnText: {
    fontSize: THEME.typography.sizes.sm,
    fontWeight: THEME.typography.weights.semibold,
    color: THEME.colors.secondary,
  },
  errorText: {
    fontSize: THEME.typography.sizes.xs,
    color: THEME.colors.danger,
    marginTop: THEME.spacing.xs,
  },
  strip: { marginTop: THEME.spacing.sm },
  thumbWrap: { marginRight: THEME.spacing.sm, position: 'relative' },
  thumb: {
    width: 76,
    height: 76,
    borderRadius: THEME.radius.md,
    backgroundColor: THEME.colors.muted,
  },
  thumbActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 4,
  },
  iconBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 3,
    borderRadius: THEME.radius.sm,
    backgroundColor: THEME.colors.primary,
  },
  previewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: THEME.spacing.md,
  },
  closePreview: { position: 'absolute', top: 48, right: 20, zIndex: 10 },
  fullImage: { width: '100%', height: '80%' },
});

export default PhotoEvidencePicker;
