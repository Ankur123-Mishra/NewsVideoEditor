import React from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {clipDuration, slotDuration} from '../../frames/timeline';
import type {FrameClip} from '../../types';
import {Colors, Radii, Spacing} from '../../constants/theme';
import {formatDuration} from '../../utils/format';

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
  onToggleMute?: (clipId: string) => void;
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
  onToggleMute,
}: SlotClipsCardProps) {
  const title = slotCount > 1 ? `Slot ${slotIndex + 1}` : 'Clips';
  const isActive = active && slotCount > 1;
  return (
    <Pressable
      onPress={onActivate}
      style={[styles.card, isActive && styles.cardActive]}>
      {isActive ? <View style={styles.activeBar} /> : null}
      <View style={styles.header}>
        <View style={[styles.badge, isActive && styles.badgeActive]}>
          <Text style={[styles.badgeText, isActive && styles.badgeTextActive]}>
            {slotIndex + 1}
          </Text>
        </View>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.sub}>
            {clips.length === 0
              ? 'No media yet'
              : `${clips.length} clip${clips.length === 1 ? '' : 's'}`}
          </Text>
        </View>
        <View style={styles.durationChip}>
          <Text style={styles.duration}>
            {formatDuration(slotDuration(clips, photoTime))}
          </Text>
        </View>
      </View>

      <Pressable
        style={[styles.addBtn, clips.length === 0 && styles.addBtnEmpty]}
        onPress={onAdd}>
        <View style={styles.addIcon}>
          <Text style={styles.addPlus}>+</Text>
        </View>
        <Text
          style={[styles.addText, clips.length === 0 && styles.addTextEmpty]}>
          {clips.length === 0 ? 'Add media' : 'Add more'}
        </Text>
      </Pressable>

      {clips.length > 0 ? (
        <View style={styles.list}>
          {clips.map((clip, i) => (
            <View key={clip.id} style={styles.clipRow}>
              <View style={styles.thumb}>
                {clip.type === 'photo' ? (
                  <Image source={{uri: clip.uri}} style={styles.thumbImg} />
                ) : (
                  <View style={styles.thumbVideo}>
                    <Text style={styles.thumbIcon}>▶</Text>
                  </View>
                )}
              </View>
              <View style={styles.clipCopy}>
                <Text style={styles.clipName} numberOfLines={1}>
                  {clip.type === 'photo' ? 'Photo' : 'Video'} {i + 1}
                </Text>
                <Text style={styles.clipMeta}>
                  {formatDuration(clipDuration(clip, photoTime))}
                </Text>
              </View>
              {clip.type === 'video' && onToggleMute ? (
                <Pressable
                  onPress={() => onToggleMute(clip.id)}
                  style={styles.iconBtn}>
                  <Text style={styles.iconText}>{clip.muted ? '🔇' : '🔊'}</Text>
                </Pressable>
              ) : null}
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
                <Text style={[styles.iconText, styles.remove]}>×</Text>
              </Pressable>
            </View>
          ))}
          <Pressable onPress={onClear} style={styles.clear}>
            <Text style={styles.clearText}>Clear all</Text>
          </Pressable>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#12151C',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    overflow: 'hidden',
  },
  cardActive: {
    borderColor: 'rgba(255,77,94,0.4)',
    backgroundColor: '#161A24',
  },
  activeBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: Colors.accentSoft,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.sm,
  },
  badge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeActive: {
    backgroundColor: 'rgba(225,29,46,0.2)',
  },
  badgeText: {
    color: Colors.textSecondary,
    fontWeight: '700',
    fontSize: 13,
  },
  badgeTextActive: {
    color: Colors.accentSoft,
  },
  headerCopy: {
    flex: 1,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  sub: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 1,
  },
  durationChip: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  duration: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    paddingVertical: 12,
  },
  addBtnEmpty: {
    borderColor: 'rgba(255,77,94,0.35)',
    backgroundColor: 'rgba(225,29,46,0.1)',
  },
  addIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPlus: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '500',
    marginTop: -1,
  },
  addText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  addTextEmpty: {
    color: Colors.accentSoft,
  },
  list: {
    marginTop: Spacing.sm,
    gap: 6,
  },
  clipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: Radii.sm,
    padding: 6,
  },
  thumb: {
    width: 40,
    height: 40,
    borderRadius: 5,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  thumbVideo: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1A1E28',
  },
  thumbIcon: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
  },
  clipCopy: {
    flex: 1,
  },
  clipName: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  clipMeta: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  iconDisabled: {
    opacity: 0.25,
  },
  iconText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  remove: {
    color: Colors.danger,
    fontSize: 18,
    fontWeight: '400',
  },
  clear: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  clearText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
});
