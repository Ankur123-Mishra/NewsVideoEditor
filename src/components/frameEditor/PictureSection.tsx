import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {PictureSettings} from '../../types';
import {Colors, Radii} from '../../constants/theme';

interface PictureSectionProps {
  picture: PictureSettings;
  onChange: (patch: Partial<PictureSettings>) => void;
  onResetColor: () => void;
}

const STEP = 0.1;
const round = (n: number) => Math.round(n * 100) / 100;

interface StepperProps {
  label: string;
  display: string;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
}

function Stepper({
  label,
  display,
  canDecrease,
  canIncrease,
  onDecrease,
  onIncrease,
}: StepperProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.controls}>
        <Pressable
          disabled={!canDecrease}
          onPress={onDecrease}
          style={[styles.btn, !canDecrease && styles.btnDisabled]}>
          <Text style={styles.btnText}>−</Text>
        </Pressable>
        <Text style={styles.display}>{display}</Text>
        <Pressable
          disabled={!canIncrease}
          onPress={onIncrease}
          style={[styles.btn, !canIncrease && styles.btnDisabled]}>
          <Text style={styles.btnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function PictureSection({
  picture,
  onChange,
  onResetColor,
}: PictureSectionProps) {
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  return (
    <View>
      <Text style={styles.hint}>
        These apply to every clip in the frame.
      </Text>

      <Stepper
        label="Brightness"
        display={pct(picture.brightness)}
        canDecrease={picture.brightness > 0.5}
        canIncrease={picture.brightness < 1.5}
        onDecrease={() =>
          onChange({brightness: Math.max(0.5, round(picture.brightness - STEP))})
        }
        onIncrease={() =>
          onChange({brightness: Math.min(1.5, round(picture.brightness + STEP))})
        }
      />
      <Stepper
        label="Contrast"
        display={pct(picture.contrast)}
        canDecrease={picture.contrast > 0.5}
        canIncrease={picture.contrast < 1.5}
        onDecrease={() =>
          onChange({contrast: Math.max(0.5, round(picture.contrast - STEP))})
        }
        onIncrease={() =>
          onChange({contrast: Math.min(1.5, round(picture.contrast + STEP))})
        }
      />
      <Stepper
        label="Color"
        display={pct(picture.color)}
        canDecrease={picture.color > 0}
        canIncrease={picture.color < 2}
        onDecrease={() =>
          onChange({color: Math.max(0, round(picture.color - STEP))})
        }
        onIncrease={() =>
          onChange({color: Math.min(2, round(picture.color + STEP))})
        }
      />

      <Pressable style={styles.reset} onPress={onResetColor}>
        <Text style={styles.resetText}>Reset color</Text>
      </Pressable>

      <Stepper
        label="Photo time"
        display={`${picture.photoTime} s`}
        canDecrease={picture.photoTime > 2}
        canIncrease={picture.photoTime < 10}
        onDecrease={() =>
          onChange({photoTime: Math.max(2, picture.photoTime - 1)})
        }
        onIncrease={() =>
          onChange({photoTime: Math.min(10, picture.photoTime + 1)})
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {
    color: Colors.textMuted,
    fontSize: 15,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 17,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  btn: {
    width: 56,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.35,
  },
  btnText: {
    color: Colors.textPrimary,
    fontSize: 24,
    lineHeight: 28,
  },
  display: {
    color: Colors.textPrimary,
    fontSize: 16,
    minWidth: 52,
    textAlign: 'center',
  },
  reset: {
    alignSelf: 'flex-start',
    marginTop: 14,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceMuted,
  },
  resetText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
});
