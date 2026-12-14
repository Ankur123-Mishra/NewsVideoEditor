import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import type {FrameHeadlines, HeadlineItem, HeadlinePosition} from '../../types';
import {Colors, Radii, Spacing} from '../../constants/theme';
import {createId} from '../../utils/id';

const GOLD = Colors.accentGold;

interface HeadlineSectionProps {
  headlines: FrameHeadlines;
  seconds: number;
  onAdd: (position: HeadlinePosition, id: string) => void;
  onChange: (position: HeadlinePosition, id: string, text: string) => void;
  onRemove: (position: HeadlinePosition, id: string) => void;
  onSecondsChange: (seconds: number) => void;
}

const GROUPS: {position: HeadlinePosition; title: string; hint: string}[] = [
  {position: 'top', title: 'Top headline', hint: 'Shown in the top bar'},
  {position: 'bottom', title: 'Bottom headline', hint: 'Shown in the bottom bar'},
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

  const renderItem = (position: HeadlinePosition, item: HeadlineItem, i: number) => (
    <View key={item.id} style={styles.itemRow}>
      <View style={styles.itemNo}>
        <Text style={styles.itemNoText}>{i + 1}</Text>
      </View>
      <TextInput
        style={styles.input}
        value={item.text}
        onChangeText={text => onChange(position, item.id, text)}
        placeholder="Write headline…"
        placeholderTextColor={Colors.textMuted}
        autoFocus={item.id === focusId}
        multiline={false}
        returnKeyType="done"
      />
      <Pressable onPress={() => onRemove(position, item.id)} style={styles.remove}>
        <Text style={styles.removeText}>✕</Text>
      </Pressable>
    </View>
  );

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Headlines</Text>
      <Text style={styles.sub}>
        Add many headlines. They show one after another and repeat until the
        video ends.
      </Text>

      {GROUPS.map(group => {
        const list = headlines[group.position];
        return (
          <View key={group.position} style={styles.group}>
            <View style={styles.groupHead}>
              <Text style={styles.groupTitle}>{group.title}</Text>
              <Text style={styles.groupHint}>{group.hint}</Text>
            </View>
            {list.map((item, i) => renderItem(group.position, item, i))}
            <Pressable style={styles.addBtn} onPress={() => add(group.position)}>
              <Text style={styles.addText}>+ Add headline</Text>
            </Pressable>
          </View>
        );
      })}

      <View style={styles.timeRow}>
        <Text style={styles.timeLabel}>Each headline stays</Text>
        <View style={styles.timeControls}>
          <Pressable
            disabled={seconds <= 2}
            onPress={() => onSecondsChange(seconds - 1)}
            style={[styles.stepBtn, seconds <= 2 && styles.disabled]}>
            <Text style={styles.stepText}>−</Text>
          </Pressable>
          <Text style={styles.timeValue}>{seconds} s</Text>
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
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '600',
  },
  sub: {
    color: Colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
    marginBottom: Spacing.sm,
  },
  group: {
    marginTop: Spacing.md,
    gap: 8,
  },
  groupHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  groupTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  groupHint: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemNo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemNoText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    flex: 1,
    height: 46,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  remove: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: Colors.danger,
    fontSize: 15,
    fontWeight: '700',
  },
  addBtn: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: GOLD,
    backgroundColor: 'rgba(245,197,24,0.08)',
    borderRadius: Radii.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  addText: {
    color: GOLD,
    fontSize: 16,
    fontWeight: '600',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.lg,
  },
  timeLabel: {
    color: Colors.textSecondary,
    fontSize: 15,
  },
  timeControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 48,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.35,
  },
  stepText: {
    color: Colors.textPrimary,
    fontSize: 22,
    lineHeight: 26,
  },
  timeValue: {
    color: Colors.textPrimary,
    fontSize: 15,
    minWidth: 44,
    textAlign: 'center',
  },
});
