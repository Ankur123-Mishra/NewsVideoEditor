import React from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import type {HeadlineItem} from '../../types';
import {Colors, Radii, Spacing} from '../../constants/theme';

interface NewsLineListProps {
  title: string;
  help: string;
  placeholder: string;
  lines: HeadlineItem[];
  focusId?: string | null;
  autoFocusFirst?: boolean;
  onAdd: () => void;
  onChange: (id: string, text: string) => void;
  onRemove: (id: string) => void;
}

export function NewsLineList({
  title,
  help,
  placeholder,
  lines,
  focusId,
  autoFocusFirst,
  onAdd,
  onChange,
  onRemove,
}: NewsLineListProps) {
  return (
    <View style={styles.group}>
      <Text style={styles.title}>{title}</Text>
      {lines.map((item, i) => (
        <View key={item.id} style={styles.itemRow}>
          <Text style={styles.itemNo}>{i + 1}</Text>
          <TextInput
            style={[styles.input, item.id === focusId && styles.inputFocus]}
            value={item.text}
            onChangeText={text => onChange(item.id, text)}
            placeholder={placeholder}
            placeholderTextColor={Colors.textMuted}
            selectionColor={Colors.accent}
            cursorColor={Colors.accent}
            autoFocus={item.id === focusId || (!!autoFocusFirst && i === 0)}
            multiline={false}
            returnKeyType="done"
          />
          <Pressable
            onPress={() => onRemove(item.id)}
            style={styles.remove}
            accessibilityLabel="Remove line">
            <Text style={styles.removeText}>×</Text>
          </Pressable>
        </View>
      ))}
      <Pressable style={styles.addBtn} onPress={onAdd}>
        <Text style={styles.addText}>+ Add line</Text>
      </Pressable>
      <Text style={styles.help}>{help}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    marginBottom: Spacing.md,
    gap: 8,
  },
  title: {
    color: Colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemNo: {
    width: 18,
    color: Colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  input: {
    flex: 1,
    minHeight: 46,
    backgroundColor: '#12151C',
    borderRadius: Radii.md,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: Colors.textPrimary,
    fontSize: 16,
  },
  inputFocus: {
    borderColor: Colors.accent,
  },
  remove: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: Colors.textMuted,
    fontSize: 22,
    fontWeight: '400',
  },
  addBtn: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(225,29,46,0.45)',
    backgroundColor: 'rgba(225,29,46,0.1)',
    borderRadius: Radii.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  addText: {
    color: Colors.accentSoft,
    fontSize: 14,
    fontWeight: '700',
  },
  help: {
    color: Colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
    marginBottom: 4,
  },
});
