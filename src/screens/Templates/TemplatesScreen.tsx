import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {TemplateCard} from '../../components/home/TemplateCard';
import {getAllTemplates} from '../../templates';
import type {NewsTemplate, RootStackParamList} from '../../types';
import {Colors, Spacing, Typography} from '../../constants/theme';
 
type Nav = NativeStackNavigationProp<RootStackParamList, 'Templates'>;

export function TemplatesScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const templates = getAllTemplates();

  const onSelect = (template: NewsTemplate) => {
    navigation.navigate('VideoSelection', {templateId: template.id});
  };

  return (
    <View style={[styles.root, {paddingBottom: insets.bottom}]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.intro}>
          Choose a broadcast frame. All templates are stored locally on your
          device.
        </Text>
        <View style={styles.grid}>
          {templates.map(template => (
            <TemplateCard
              key={template.id}
              template={template}
              onSelect={onSelect}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
  },
  intro: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});
