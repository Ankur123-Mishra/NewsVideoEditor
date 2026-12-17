import React, {useEffect, useMemo, useState} from 'react';
import {
  Alert,
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NewsFramePreview} from '../../components/templates/NewsFramePreview';
import {LayeredTemplatePlayer} from '../../components/templates/LayeredTemplatePlayer';
import {ToolChip} from '../../components/editor/ToolChip';
import {EditorPanels} from '../../components/editor/EditorPanels';
import {TimelineBar} from '../../components/frameEditor/TimelineBar';
import {getTemplateById} from '../../templates';
import {useAppDispatch, useAppSelector} from '../../hooks/redux';
import {
  saveProject,
  selectActiveProject,
  setActiveProject,
  upsertLocalProject,
} from '../../store/slices/projectsSlice';
import {
  setActiveTool,
  setIsPlaying,
} from '../../store/slices/editorSlice';
import type {EditorProject, EditorTool, RootStackParamList} from '../../types';
import {Colors, Spacing, Typography} from '../../constants/theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Editor'>;
type Route = RouteProp<RootStackParamList, 'Editor'>;

const CLASSIC_TOOLS: EditorTool[] = [
  'video',
  'headline',
  'ticker',
  'logo',
  'graphics',
  'background',
  'preview',
];

const LAYERED_TOOLS: EditorTool[] = [
  'video',
  'headline',
  'ticker',
  'logo',
  'graphics',
];

export function EditorScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useAppDispatch();
  const activeTool = useAppSelector(s => s.editor.activeTool);
  const isPlaying = useAppSelector(s => s.editor.isPlaying);
  const projectFromStore = useAppSelector(s => {
    const byId = s.projects.items.find(p => p.id === route.params.projectId);
    return byId ?? selectActiveProject(s);
  });

  const [saving, setSaving] = useState(false);
  const [nameDraft, setNameDraft] = useState(projectFromStore?.name ?? 'Untitled');
  const [classicTime, setClassicTime] = useState(0);

  useEffect(() => {
    dispatch(setActiveProject(route.params.projectId));
  }, [dispatch, route.params.projectId]);

  useEffect(() => {
    if (projectFromStore?.name) {
      setNameDraft(projectFromStore.name);
    }
  }, [projectFromStore?.name]);

  const template = useMemo(
    () =>
      projectFromStore
        ? getTemplateById(projectFromStore.templateId)
        : undefined,
    [projectFromStore],
  );

  const isLayered = template?.renderMode === 'layered';

  useEffect(() => {
    if (!template) {
      return;
    }
    // Layered templates: start playing so background MP4 + ticker run immediately
    if (isLayered) {
      dispatch(setIsPlaying(true));
      if (activeTool === 'preview' || activeTool === 'background') {
        dispatch(setActiveTool('headline'));
      }
    }
  }, [template?.id, isLayered, dispatch]);

  if (!projectFromStore || !template) {
    return (
      <View style={[styles.root, {paddingTop: insets.top}]}>
        <Text style={styles.error}>Project not found.</Text>
      </View>
    );
  }

  const project = projectFromStore;
  const previewWidth = Dimensions.get('window').width - Spacing.md * 2;
  const tools = isLayered ? LAYERED_TOOLS : CLASSIC_TOOLS;

  const patchProject = (patch: Partial<EditorProject>) => {
    dispatch(
      upsertLocalProject({
        ...project,
        ...patch,
        updatedAt: new Date().toISOString(),
      }),
    );
  };

  const onSave = async () => {
    try {
      setSaving(true);
      const next = {
        ...project,
        name: nameDraft.trim() || project.name,
        updatedAt: new Date().toISOString(),
      };
      dispatch(upsertLocalProject(next));
      await dispatch(saveProject(next)).unwrap();
      Alert.alert('Saved', 'Project saved on this device.');
    } catch (e) {
      Alert.alert('Save failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  const togglePlay = () => dispatch(setIsPlaying(!isPlaying));

  return (
    <View style={[styles.root, {paddingTop: insets.top, paddingBottom: insets.bottom}]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
        <TextInput
          style={styles.nameInput}
          value={nameDraft}
          onChangeText={setNameDraft}
          onEndEditing={() =>
            patchProject({name: nameDraft.trim() || project.name})
          }
          placeholder="Project name"
          placeholderTextColor={Colors.textMuted}
        />
        <Pressable onPress={onSave} disabled={saving} hitSlop={8}>
          <Text style={styles.headerAction}>{saving ? '…' : 'Save'}</Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('Export', {projectId: project.id})}
          hitSlop={8}>
          <Text style={[styles.headerAction, styles.export]}>Export</Text>
        </Pressable>
      </View>

      <View style={styles.previewWrap}>
        {isLayered ? (
          <LayeredTemplatePlayer
            template={template}
            project={project}
            width={previewWidth}
            playing={isPlaying}
            onPlayingChange={playing => dispatch(setIsPlaying(playing))}
            muted={false}
            autoPlay
          />
        ) : (
          <>
            <Pressable onPress={togglePlay}>
              <NewsFramePreview
                template={template}
                project={project}
                width={previewWidth}
                playing={isPlaying}
                muted={false}
              />
            </Pressable>
            <View style={styles.classicTransport}>
              <TimelineBar
                playing={isPlaying}
                time={classicTime}
                duration={Math.max(project.video?.duration ?? 15, 15)}
                onTogglePlay={togglePlay}
                onSeek={setClassicTime}
                onSeekEnd={setClassicTime}
              />
            </View>
          </>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.toolbar}
        style={styles.toolbarScroll}>
        {tools.map(tool => (
          <ToolChip
            key={tool}
            tool={tool}
            active={activeTool === tool}
            onPress={() => dispatch(setActiveTool(tool))}
          />
        ))}
      </ScrollView>

      <View style={styles.panelWrap}>
        <EditorPanels
          tool={activeTool === 'preview' ? 'headline' : activeTool}
          project={project}
          onChange={patchProject}
          isPlaying={isPlaying}
          onTogglePlay={togglePlay}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  back: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
    width: 58,
  },
  nameInput: {
    flex: 1,
    color: Colors.textPrimary,
    ...Typography.subtitle,
    fontSize: 15,
    paddingVertical: 6,
  },
  headerAction: {
    color: Colors.textPrimary,
    fontWeight: '700',
    paddingHorizontal: 6,
  },
  export: {
    color: Colors.accentSoft,
  },
  previewWrap: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: '#05080F',
  },
  classicTransport: {
    width: '100%',
    marginTop: 10,
  },
  toolbarScroll: {
    maxHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  toolbar: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  panelWrap: {
    flex: 1,
    backgroundColor: Colors.backgroundElevated,
  },
  error: {
    color: Colors.danger,
    padding: Spacing.lg,
  },
});
