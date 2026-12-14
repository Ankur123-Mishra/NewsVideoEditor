import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Colors, Spacing} from '../../constants/theme';

const PRESETS = [
  '#FFFFFF',
  '#111827',
  '#E11D2E',
  '#1B6BFF',
  '#F5C518',
  '#22C55E',
  '#0B1220',
  '#7F1D1D',
];

interface ColorSwatchRowProps {
  value: string;
  onChange: (color: string) => void;
}

export function ColorSwatchRow({value, onChange}: ColorSwatchRowProps) {
  return (
    <View style={styles.row}>
      {PRESETS.map(color => (
        <Pressable
          key={color}
          onPress={() => onChange(color)}
          style={[
            styles.swatch,
            {backgroundColor: color},
            value?.toLowerCase() === color.toLowerCase() && styles.selected,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginVertical: Spacing.sm,
  },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selected: {
    borderWidth: 2,
    borderColor: Colors.accentGold,
  },
});
