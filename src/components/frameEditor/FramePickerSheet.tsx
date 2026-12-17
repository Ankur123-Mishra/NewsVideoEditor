import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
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
  const insets = useSafeAreaInsets();

  if (!visible) {
    return null;
  }

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, {paddingBottom: Math.max(insets.bottom, Spacing.lg)}]}>
        <View style={styles.handle} />
        <Text style={styles.title}>Choose frame</Text>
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
                  <Image
                    source={frame.poster}
                    style={styles.thumbImage}
                    resizeMode="cover"
                  />
                  {active ? <View style={styles.activeBadge} /> : null}
                </View>
                <Text style={[styles.name, active && styles.nameActive]}>
                  {frame.name}
                </Text>
                <Text style={styles.sub} numberOfLines={1}>
                  {frame.subtitle}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <Pressable onPress={onClose} style={styles.close}>
          <Text style={styles.closeText}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    zIndex: 40,
    elevation: 24,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: '#12151C',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: Spacing.lg,
    paddingTop: Spacing.sm,
    maxHeight: '82%',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginBottom: Spacing.md,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    marginBottom: Spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.sm,
  },
  card: {
    width: '48%',
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    padding: 8,
  },
  cardActive: {
    borderColor: 'rgba(255,77,94,0.55)',
  },
  thumb: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#1A1208',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  activeBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accentSoft,
  },
  name: {
    color: Colors.textPrimary,
    fontWeight: '600',
    marginTop: 8,
    fontSize: 13,
  },
  nameActive: {
    color: Colors.accentSoft,
  },
  sub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  close: {
    marginTop: Spacing.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  closeText: {
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
});
