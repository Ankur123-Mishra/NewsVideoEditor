import React from 'react';
import {Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {Colors, Radii, Spacing} from '../../constants/theme';

interface AddMediaSheetProps {
  visible: boolean;
  title?: string;
  onGallery: () => void;
  onCamera: () => void;
  onClose: () => void;
}

export function AddMediaSheet({
  visible,
  title = 'Add videos or photos',
  onGallery,
  onCamera,
  onClose,
}: AddMediaSheetProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <Text style={styles.title}>{title}</Text>
        <Pressable style={styles.option} onPress={onGallery}>
          <Text style={styles.optionText}>🖼️  From gallery</Text>
        </Pressable>
        <Pressable style={styles.option} onPress={onCamera}>
          <Text style={styles.optionText}>🎥  Record with camera</Text>
        </Pressable>
        <Pressable style={[styles.option, styles.close]} onPress={onClose}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  option: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 15,
    alignItems: 'center',
  },
  optionText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  close: {
    backgroundColor: 'transparent',
  },
  closeText: {
    color: Colors.textSecondary,
    fontSize: 15,
  },
});
