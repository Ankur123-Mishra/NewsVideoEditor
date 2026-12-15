import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {TRANSITIONS} from '../../frames/transitions';
import type {TransitionId} from '../../types';
import {Colors, Radii} from '../../constants/theme';

interface TransitionSectionProps {
  selected: TransitionId;
  onSelect: (id: TransitionId) => void;
}

export function TransitionSection({selected, onSelect}: TransitionSectionProps) {
  return (
    <View>
      <View style={styles.chips}>
        {TRANSITIONS.map(t => {
          const active = t.id === selected;
          return (
            <Pressable
              key={t.id}
              onPress={() => onSelect(t.id)}
              style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.hint}>Applies between clips in the same slot.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  chipActive: {
    borderColor: 'rgba(255,77,94,0.55)',
    backgroundColor: 'rgba(225,29,46,0.14)',
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  chipTextActive: {
    color: Colors.accentSoft,
    fontWeight: '600',
  },
  hint: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 12,
  },
});
