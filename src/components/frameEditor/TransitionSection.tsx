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
      <Text style={styles.hint}>
        Tap one to preview. It plays when one clip changes to the next.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceMuted,
  },
  chipActive: {
    borderColor: Colors.accentGold,
    backgroundColor: 'rgba(245,197,24,0.12)',
  },
  chipText: {
    color: Colors.textPrimary,
    fontSize: 15,
  },
  chipTextActive: {
    color: Colors.accentGold,
    fontWeight: '600',
  },
  hint: {
    color: Colors.textMuted,
    fontSize: 15,
    marginTop: 14,
  },
});
