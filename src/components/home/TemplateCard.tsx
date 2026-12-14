import React, {useMemo} from 'react';
import {Dimensions, Pressable, StyleSheet, Text, View} from 'react-native';
import type {NewsTemplate} from '../../types';
import {createProjectFromTemplate} from '../../store/slices/projectsSlice';
import {NewsFramePreview} from '../templates/NewsFramePreview';
import {AppButton} from '../common/AppButton';
import {Colors, Radii, Shadows, Spacing, Typography} from '../../constants/theme';

interface TemplateCardProps {
  template: NewsTemplate;
  onSelect: (template: NewsTemplate) => void;
}

const CARD_GAP = Spacing.md;
const SCREEN_PADDING = Spacing.lg;
const CARD_WIDTH =
  (Dimensions.get('window').width - SCREEN_PADDING * 2 - CARD_GAP) / 2;

export function TemplateCard({template, onSelect}: TemplateCardProps) {
  const previewProject = useMemo(
    () => createProjectFromTemplate(template.id, template.name),
    [template.id, template.name],
  );

  return (
    <Pressable
      onPress={() => onSelect(template)}
      style={({pressed}) => [styles.card, pressed && styles.pressed]}>
      <View style={[styles.previewWrap, {backgroundColor: template.previewColor}]}>
        <NewsFramePreview
          template={template}
          project={previewProject}
          width={CARD_WIDTH - 16}
          playing={false}
          showPlaceholderVideo
        />
        <View style={[styles.accentBar, {backgroundColor: template.accentColor}]} />
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {template.name}
      </Text>
      <Text style={styles.description} numberOfLines={2}>
        {template.description}
      </Text>
      <AppButton
        title="Select Template"
        onPress={() => onSelect(template)}
        style={styles.button}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
    marginBottom: CARD_GAP,
    ...Shadows.card,
  },
  pressed: {
    opacity: 0.92,
    transform: [{scale: 0.98}],
  },
  previewWrap: {
    borderRadius: Radii.md,
    padding: 8,
    marginBottom: Spacing.sm,
    overflow: 'hidden',
  },
  accentBar: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    right: 0,
    height: 3,
  },
  name: {
    ...Typography.subtitle,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  description: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 4,
    marginBottom: Spacing.sm,
    minHeight: 32,
  },
  button: {
    minHeight: 38,
  },
});
