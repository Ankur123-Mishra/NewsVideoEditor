import React from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import Video from 'react-native-video';
import {FRAMES} from '../../frames/frames';
import type {FrameId} from '../../types';
import {Colors, Radii, Spacing} from '../../constants/theme';

interface FramePickerSheetProps {
  visible: boolean;
  selected: FrameId;
  onSelect: (id: FrameId) => void;
  onClose: () => void;
}

export function FramePickerSheet({
  visible,
  selected,
  onSelect,
  onClose,
}: FramePickerSheetProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <Text style={styles.title}>Choose a frame</Text>
        <ScrollView contentContainerStyle={styles.grid}>
          {FRAMES.map(frame => {
            const active = frame.id === selected;
            return (
              <Pressable
                key={frame.id}
                onPress={() => {
                  onSelect(frame.id);
                  onClose();
                }}
                style={[styles.card, active && styles.cardActive]}>
                <View style={styles.thumb}>
                  {visible ? (
                    <Video
                      source={frame.source}
                      style={StyleSheet.absoluteFill}
                      resizeMode="cover"
                      paused
                      muted
                      controls={false}
                    />
                  ) : null}
                </View>
                <Text style={[styles.name, active && styles.nameActive]}>
                  {frame.name}
                </Text>
                <Text style={styles.sub}>{frame.subtitle}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <Pressable onPress={onClose} style={styles.close}>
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
    maxHeight: '80%',
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.md,
  },
  card: {
    width: '48%',
    borderRadius: Radii.lg,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.backgroundElevated,
    padding: 8,
  },
  cardActive: {
    borderColor: Colors.accentGold,
  },
  thumb: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: Radii.sm,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  name: {
    color: Colors.textPrimary,
    fontWeight: '700',
    marginTop: 8,
    fontSize: 14,
  },
  nameActive: {
    color: Colors.accentGold,
  },
  sub: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  close: {
    marginTop: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    paddingVertical: 14,
    alignItems: 'center',
  },
  closeText: {
    color: Colors.textSecondary,
    fontSize: 15,
  },
});
