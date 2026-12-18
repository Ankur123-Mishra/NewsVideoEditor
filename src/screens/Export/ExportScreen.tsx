import React, {useRef, useState, type ElementRef} from 'react';
import {
  Alert,
  Dimensions,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import ViewShot from 'react-native-view-shot';
import {AppButton} from '../../components/common/AppButton';
import {NewsFramePreview} from '../../components/templates/NewsFramePreview';
import {getTemplateById} from '../../templates';
import {useAppDispatch, useAppSelector} from '../../hooks/redux';
import {
  setExportError,
  setExportProgress,
  setExportResolution,
  setIsExporting,
} from '../../store/slices/editorSlice';
import {saveProject, upsertLocalProject} from '../../store/slices/projectsSlice';
import {exportNewsVideo} from '../../services/rendering/exportService';
import type {ExportResolution, RootStackParamList} from '../../types';
import {templateHasMedia} from '../../templates/slotClips';
import {Colors, Radii, Spacing, Typography} from '../../constants/theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Export'>;
type Route = RouteProp<RootStackParamList, 'Export'>;

const RESOLUTIONS: ExportResolution[] = ['720p', '1080p', 'original'];

export function ExportScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useAppDispatch();
  const news = useAppSelector(s => s.frameEditor.news);
  const project = useAppSelector(s =>
    s.projects.items.find(p => p.id === route.params.projectId),
  );
  const {exportResolution, isExporting, exportProgress, exportError} =
    useAppSelector(s => s.editor);
  const [resultPath, setResultPath] = useState<string | null>(null);
  const shotRef = useRef<ElementRef<typeof ViewShot>>(null);

  if (!project) {
    return (
      <View style={styles.root}>
        <Text style={styles.error}>Project not found.</Text>
      </View>
    );
  }

  const template = getTemplateById(project.templateId);
  if (!template) {
    return (
      <View style={styles.root}>
        <Text style={styles.error}>Template missing.</Text>
      </View>
    );
  }

  const previewWidth = Dimensions.get('window').width - Spacing.lg * 2;

  const onExport = async () => {
    try {
      dispatch(setIsExporting(true));
      dispatch(setExportProgress(0));

      let overlaySnapshot: string | undefined;
      try {
        overlaySnapshot = await shotRef.current?.capture?.();
      } catch {
        overlaySnapshot = undefined;
      }

      const meta = await exportNewsVideo(project, {
        resolution: exportResolution,
        overlaySnapshotUri: overlaySnapshot,
        onProgress: p => dispatch(setExportProgress(p)),
      });

      const updated = {
        ...project,
        lastExportedPath: meta.filePath,
        updatedAt: new Date().toISOString(),
      };
      dispatch(upsertLocalProject(updated));
      await dispatch(saveProject(updated));

      setResultPath(meta.filePath);
      dispatch(setIsExporting(false));
      dispatch(setExportProgress(1));
      Alert.alert(
        'Export complete',
        'Video saved to your gallery and app Exports folder.',
        [{text: 'Done', onPress: () => navigation.navigate('FrameEditor')}],
      );
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Export failed';
      dispatch(setExportError(message));
      Alert.alert('Export failed', message);
    }
  };

  return (
    <View style={[styles.root, {paddingBottom: insets.bottom + 16}]}>
      <Text style={styles.title}>Export News Video</Text>
      <Text style={styles.subtitle}>
        Renders a real local MP4 with your selected video and composition
        metadata. Overlay snapshot is captured from the live preview for
        burn-in when the compositor is available.
      </Text>

      <View style={styles.preview}>
        <ViewShot
          ref={shotRef}
          options={{format: 'png', quality: 1, result: 'tmpfile'}}>
          <NewsFramePreview
            template={template}
            project={project}
            width={previewWidth}
            playing
            muted
            news={news}
          />
        </ViewShot>
      </View>

      <Text style={styles.label}>Resolution</Text>
      <View style={styles.row}>
        {RESOLUTIONS.map(res => (
          <AppButton
            key={res}
            title={res}
            variant={exportResolution === res ? 'primary' : 'secondary'}
            onPress={() => dispatch(setExportResolution(res))}
            style={styles.flex}
          />
        ))}
      </View>

      {isExporting ? (
        <View style={styles.progressCard}>
          <Text style={styles.progressText}>
            Exporting… {Math.round(exportProgress * 100)}%
          </Text>
          <View style={styles.barTrack}>
            <View
              style={[styles.barFill, {width: `${Math.round(exportProgress * 100)}%`}]}
            />
          </View>
        </View>
      ) : null}

      {exportError ? <Text style={styles.error}>{exportError}</Text> : null}
      {resultPath ? (
        <Text style={styles.result} numberOfLines={2}>
          Saved: {resultPath}
        </Text>
      ) : null}

      <AppButton
        title={isExporting ? 'Exporting…' : 'Export to Gallery'}
        onPress={onExport}
        loading={isExporting}
        disabled={
          isExporting ||
          !templateHasMedia(project)
        }
      />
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
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  preview: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  label: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  flex: {
    flex: 1,
  },
  progressCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  progressText: {
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
    fontWeight: '600',
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  barFill: {
    height: 8,
    backgroundColor: Colors.accent,
  },
  error: {
    color: Colors.danger,
    marginBottom: Spacing.md,
  },
  result: {
    color: Colors.success,
    marginBottom: Spacing.md,
    fontSize: 12,
  },
});
