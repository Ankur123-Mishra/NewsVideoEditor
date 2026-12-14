import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {EditorProject} from '../../types';
import {formatDateTime, truncate} from '../../utils/format';
import {getTemplateById} from '../../templates';
import {Colors, Radii, Spacing, Typography} from '../../constants/theme';

interface ProjectListItemProps {
  project: EditorProject;
  onPress: () => void;
  onLongPress?: () => void;
}

export function ProjectListItem({
  project,
  onPress,
  onLongPress,
}: ProjectListItemProps) {
  const template = getTemplateById(project.templateId);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({pressed}) => [styles.row, pressed && styles.pressed]}>
      <View
        style={[
          styles.swatch,
          {backgroundColor: template?.accentColor ?? Colors.accent},
        ]}
      />
      <View style={styles.meta}>
        <Text style={styles.name}>{truncate(project.name, 36)}</Text>
        <Text style={styles.sub}>
          {template?.name ?? project.templateId} · {formatDateTime(project.updatedAt)}
        </Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  pressed: {
    opacity: 0.9,
  },
  swatch: {
    width: 10,
    height: 42,
    borderRadius: 4,
    marginRight: Spacing.md,
  },
  meta: {
    flex: 1,
  },
  name: {
    ...Typography.subtitle,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  sub: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  chevron: {
    color: Colors.textMuted,
    fontSize: 24,
    marginLeft: Spacing.sm,
  },
});
