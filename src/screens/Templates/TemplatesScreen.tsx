import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {TemplateCard} from '../../components/home/TemplateCard';
import {getAllTemplates} from '../../templates';
import {useAppDispatch} from '../../hooks/redux';
import {
  createProjectFromTemplate,
  saveProject,
  setActiveProject,
  upsertLocalProject,
} from '../../store/slices/projectsSlice';
import {setStudioTemplate} from '../../store/slices/frameEditorSlice';
import type {NewsTemplate, RootStackParamList} from '../../types';
import {Colors, Spacing, Typography} from '../../constants/theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Templates'>;
 
export function TemplatesScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const dispatch = useAppDispatch();
  const templates = getAllTemplates();

  const onSelect = async (template: NewsTemplate) => {
    const project = createProjectFromTemplate(template.id, template.name);
    dispatch(upsertLocalProject(project));
    dispatch(setActiveProject(project.id));
    dispatch(setStudioTemplate(template.id));
    await dispatch(saveProject(project));
    navigation.navigate('FrameEditor', {projectId: project.id});
  };

  return (
    <View style={[styles.root, {paddingBottom: insets.bottom}]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.links}>
          <Pressable onPress={() => navigation.navigate('FrameEditor')}>
            <Text style={styles.link}>Studio</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Projects')}>
            <Text style={styles.link}>My Projects</Text>
          </Pressable>
        </View>
        <Text style={styles.intro}>
          Choose the Bharat News JSON frame. Background, banners, logo aur video
          slots layout se set hote hain — values editor me change kar sakte ho.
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
  links: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  link: {
    ...Typography.caption,
    color: Colors.accentSoft,
    fontWeight: '700',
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
