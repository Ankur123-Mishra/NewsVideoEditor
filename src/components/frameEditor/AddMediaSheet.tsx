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
  title = 'Add media',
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
        <View style={styles.handle} />
        <Text style={styles.title}>{title}</Text>
        <Pressable style={styles.option} onPress={onGallery}>
          <View style={styles.optionIcon}>
            <Text style={styles.optionIconText}>▢</Text>
          </View>
          <View style={styles.optionCopy}>
            <Text style={styles.optionText}>Gallery</Text>
            <Text style={styles.optionSub}>Photos and videos from library</Text>
          </View>
        </Pressable>
        <Pressable style={styles.option} onPress={onCamera}>
          <View style={styles.optionIcon}>
            <Text style={styles.optionIconText}>◎</Text>
          </View>
          <View style={styles.optionCopy}>
            <Text style={styles.optionText}>Camera</Text>
            <Text style={styles.optionSub}>Record a new clip</Text>
          </View>
        </Pressable>
        <Pressable style={styles.close} onPress={onClose}>
          <Text style={styles.closeText}>Cancel</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    backgroundColor: '#12151C',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginBottom: Spacing.sm,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.07)',
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  optionIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionIconText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  optionCopy: {
    flex: 1,
  },
  optionText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  optionSub: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  close: {
    marginTop: 4,
    paddingVertical: 14,
    alignItems: 'center',
  },
  closeText: {
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
});
