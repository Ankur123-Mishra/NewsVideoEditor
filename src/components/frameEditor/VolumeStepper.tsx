import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Colors} from '../../constants/theme';

interface VolumeStepperProps {
  value: number;
  onChange: (value: number) => void;
}

export function VolumeStepper({value, onChange}: VolumeStepperProps) {
  const pct = Math.round(value * 100);
  return (
    <View style={styles.row}>
      <Pressable
        disabled={value <= 0}
        onPress={() => onChange(Math.max(0, +(value - 0.1).toFixed(2)))}
        style={[styles.btn, value <= 0 && styles.disabled]}>
        <Text style={styles.btnText}>−</Text>
      </Pressable>
      <Text style={styles.value}>{pct}%</Text>
      <Pressable
        disabled={value >= 1}
        onPress={() => onChange(Math.min(1, +(value + 0.1).toFixed(2)))}
        style={[styles.btn, value >= 1 && styles.disabled]}>
        <Text style={styles.btnText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  btn: {
    width: 44,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.35,
  },
  btnText: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: '500',
    lineHeight: 24,
  },
  value: {
    minWidth: 52,
    textAlign: 'center',
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
