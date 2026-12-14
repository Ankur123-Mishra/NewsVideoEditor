import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import type {EditorTool} from '../../types';
import {Colors, Radii, Spacing, Typography} from '../../constants/theme';

const LABELS: Record<EditorTool, string> = {
  video: 'Video',
  headline: 'Headline',
  ticker: 'Ticker',
  logo: 'Logo',
  graphics: 'Graphics',
  background: 'Background',
  preview: 'Preview',
};

interface ToolChipProps {
  tool: EditorTool;
  active: boolean;
  onPress: () => void;
}

export function ToolChip({tool, active, onPress}: ToolChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.active]}>
      <Text style={[styles.label, active && styles.activeLabel]}>
        {LABELS[tool]}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: Spacing.sm,
  },
  active: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  label: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  activeLabel: {
    color: Colors.white,
  },
});
