import React from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {clipDuration, slotDuration} from '../../frames/timeline';
import type {FrameClip} from '../../types';
import {Colors, Radii, Spacing} from '../../constants/theme';
import {formatDuration} from '../../utils/format';

const GOLD = Colors.accentGold;

interface SlotClipsCardProps {
  slotIndex: number;
  slotCount: number;
  clips: FrameClip[];
  photoTime: number;
  active: boolean;
  onActivate: () => void;
  onAdd: () => void;
  onRemove: (clipId: string) => void;
  onMove: (clipId: string, direction: -1 | 1) => void;
  onClear: () => void;
}

export function SlotClipsCard({
  slotIndex,
  slotCount,
  clips,
  photoTime,
  active,
  onActivate,
  onAdd,
  onRemove,
  onMove,
  onClear,
}: SlotClipsCardProps) {
  const title = slotCount > 1 ? `Clips · Frame ${slotIndex + 1}` : 'Clips';
  return (
    <Pressable
      onPress={onActivate}
      style={[styles.card, active && slotCount > 1 && styles.cardActive]}>
      <View style={styles.header}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{slotIndex + 1}</Text>
        </View>
        <View style={{flex: 1}}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.sub}>Video and photo</Text>
        </View>
        <Text style={styles.duration}>
          {formatDuration(slotDuration(clips, photoTime))}
        </Text>
      </View>

      <Pressable style={styles.addBtn} onPress={onAdd}>
        <Text style={styles.addText}>
          {clips.length === 0
            ? '+ Add videos or photos'
            : '+ Add more videos or photos'}
        </Text>
      </Pressable>

      {clips.length === 0 ? (
        <Text style={styles.empty}>Add clips for this frame.</Text>
      ) : (
        <View style={styles.list}>
          {clips.map((clip, i) => (
            <View key={clip.id} style={styles.clipRow}>
              <View style={styles.thumb}>
                {clip.type === 'photo' ? (
                  <Image source={{uri: clip.uri}} style={styles.thumbImg} />
                ) : (
                  <Text style={styles.thumbIcon}>🎞</Text>
                )}
              </View>
              <View style={{flex: 1}}>
                <Text style={styles.clipName} numberOfLines={1}>
                  {i + 1}. {clip.type === 'photo' ? 'Photo' : 'Video'}
                </Text>
                <Text style={styles.clipMeta}>
                  {formatDuration(clipDuration(clip, photoTime))}
                </Text>
              </View>
              <Pressable
                disabled={i === 0}
                onPress={() => onMove(clip.id, -1)}
                style={[styles.iconBtn, i === 0 && styles.iconDisabled]}>
                <Text style={styles.iconText}>↑</Text>
              </Pressable>
              <Pressable
                disabled={i === clips.length - 1}
                onPress={() => onMove(clip.id, 1)}
                style={[
                  styles.iconBtn,
                  i === clips.length - 1 && styles.iconDisabled,
                ]}>
                <Text style={styles.iconText}>↓</Text>
              </Pressable>
              <Pressable onPress={() => onRemove(clip.id)} style={styles.iconBtn}>
                <Text style={[styles.iconText, styles.remove]}>✕</Text>
              </Pressable>
            </View>
          ))}
          <Pressable onPress={onClear} style={styles.clear}>
            <Text style={styles.clearText}>Remove all clips</Text>
          </Pressable>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    borderLeftColor: GOLD,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  cardActive: {
    borderColor: GOLD,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: Spacing.md,
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#1A1300',
    fontWeight: '800',
    fontSize: 18,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '600',
  },
  sub: {
    color: Colors.textMuted,
    fontSize: 14,
  },
  duration: {
    color: Colors.textSecondary,
    fontSize: 15,
  },
  addBtn: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: GOLD,
    backgroundColor: 'rgba(245,197,24,0.08)',
    borderRadius: Radii.lg,
    paddingVertical: 22,
    alignItems: 'center',
  },
  addText: {
    color: GOLD,
    fontSize: 18,
    fontWeight: '600',
  },
  empty: {
    color: Colors.textMuted,
    fontSize: 15,
    marginTop: 12,
  },
  list: {
    marginTop: 12,
    gap: 8,
  },
  clipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radii.md,
    padding: 8,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: Radii.sm,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  thumbIcon: {
    fontSize: 22,
  },
  clipName: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  clipMeta: {
    color: Colors.textMuted,
    fontSize: 13,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
  },
  iconDisabled: {
    opacity: 0.3,
  },
  iconText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  remove: {
    color: Colors.danger,
  },
  clear: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
  },
  clearText: {
    color: Colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
});
