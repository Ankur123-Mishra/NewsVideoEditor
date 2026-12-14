import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Colors, Spacing, Typography} from '../../constants/theme';

export function SettingsScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, {paddingBottom: insets.bottom + 16}]}>
      <Text style={styles.title}>Settings</Text>
      <View style={styles.card}>
        <Text style={styles.rowLabel}>App</Text>
        <Text style={styles.rowValue}>News Editor</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.rowLabel}>Mode</Text>
        <Text style={styles.rowValue}>Fully offline · on-device storage</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.rowLabel}>Privacy</Text>
        <Text style={styles.rowValue}>
          Projects, videos, logos, and exports stay on this device. No cloud
          sync.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
  },
  title: {
    ...Typography.title,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  rowLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  rowValue: {
    ...Typography.body,
    color: Colors.textPrimary,
    lineHeight: 20,
  },
});
