import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import type {FrameHeadlines, HeadlineItem, HeadlinePosition} from '../../types';
import {Colors, Radii, Spacing} from '../../constants/theme';
import {createId} from '../../utils/id';

interface HeadlineSectionProps {
  headlines: FrameHeadlines;
  seconds: number;
  onAdd: (position: HeadlinePosition, id: string) => void;
  onChange: (position: HeadlinePosition, id: string, text: string) => void;
  onRemove: (position: HeadlinePosition, id: string) => void;
  onSecondsChange: (seconds: number) => void;
}

const GROUPS: {position: HeadlinePosition; title: string}[] = [
  {position: 'top', title: 'Top bar'},
  {position: 'bottom', title: 'Bottom bar'},
];

export function HeadlineSection({
  headlines,
  seconds,
  onAdd,
  onChange,
  onRemove,
  onSecondsChange,
}: HeadlineSectionProps) {
  const [focusId, setFocusId] = useState<string | null>(null);

  const add = (position: HeadlinePosition) => {
    const id = createId('hl');
    setFocusId(id);
    onAdd(position, id);
  };

  const renderItem = (
    position: HeadlinePosition,
    item: HeadlineItem,
    i: number,
  ) => (
    <View key={item.id} style={styles.itemRow}>
      <Text style={styles.itemNo}>{i + 1}</Text>
      <TextInput
        style={styles.input}
        value={item.text}
        onChangeText={text => onChange(position, item.id, text)}
        placeholder="Headline text"
        placeholderTextColor={Colors.textMuted}
        autoFocus={item.id === focusId}
        multiline={false}
        returnKeyType="done"
      />
      <Pressable
        onPress={() => onRemove(position, item.id)}
        style={styles.remove}>
        <Text style={styles.removeText}>×</Text>
      </Pressable>
    </View>
  );

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Headlines</Text>
      <Text style={styles.sub}>
        Cycle through lines on the frame bars while the video plays.
      </Text>

      {GROUPS.map(group => {
        const list = headlines[group.position];
        return (
          <View key={group.position} style={styles.group}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            {list.map((item, i) => renderItem(group.position, item, i))}
            <Pressable style={styles.addBtn} onPress={() => add(group.position)}>
              <Text style={styles.addText}>+ Add line</Text>
            </Pressable>
          </View>
        );
      })}

      <View style={styles.timeRow}>
        <Text style={styles.timeLabel}>Hold each line</Text>
        <View style={styles.timeControls}>
          <Pressable
            disabled={seconds <= 2}
            onPress={() => onSecondsChange(seconds - 1)}
            style={[styles.stepBtn, seconds <= 2 && styles.disabled]}>
            <Text style={styles.stepText}>−</Text>
          </Pressable>
          <Text style={styles.timeValue}>{seconds}s</Text>
          <Pressable
            disabled={seconds >= 15}
            onPress={() => onSecondsChange(seconds + 1)}
            style={[styles.stepBtn, seconds >= 15 && styles.disabled]}>
            <Text style={styles.stepText}>+</Text>
          </Pressable>
        </View>
      </View>
    </View>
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
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  sub: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
    marginBottom: Spacing.xs,
  },
  group: {
    marginTop: Spacing.md,
    gap: 6,
  },
  groupTitle: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemNo: {
    width: 16,
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  input: {
    flex: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: Radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 11,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  remove: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: Colors.textMuted,
    fontSize: 18,
    fontWeight: '400',
  },
  addBtn: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: Radii.sm,
    paddingVertical: 10,
    alignItems: 'center',
  },
  addText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  timeLabel: {
    color: Colors.textMuted,
    fontSize: 13,
  },
  timeControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 36,
    height: 32,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.3,
  },
  stepText: {
    color: Colors.textPrimary,
    fontSize: 18,
    lineHeight: 22,
  },
  timeValue: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    minWidth: 36,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
