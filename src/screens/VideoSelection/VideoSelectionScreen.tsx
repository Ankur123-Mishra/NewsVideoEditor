import React, {useMemo, useState} from 'react';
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
import Video from 'react-native-video';
import {SAFE_VIDEO_PROPS} from '../../components/common/videoPlayback';
import {AppButton} from '../../components/common/AppButton';
import {NewsFramePreview} from '../../components/templates/NewsFramePreview';
import {getTemplateById} from '../../templates';
import {pickVideoFromGallery} from '../../services/gallery/mediaPicker';
import {useAppDispatch, useAppSelector} from '../../hooks/redux';
import {
  createProjectFromTemplate,
  saveProject,
  upsertLocalProject,
} from '../../store/slices/projectsSlice';
import type {RootStackParamList, VideoAsset} from '../../types';
import {Colors, Radii, Spacing, Typography} from '../../constants/theme';
import {formatDuration} from '../../utils/format';

type Nav = NativeStackNavigationProp<RootStackParamList, 'VideoSelection'>;
type Route = RouteProp<RootStackParamList, 'VideoSelection'>;

export function VideoSelectionScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const dispatch = useAppDispatch();
  const existing = useAppSelector(s =>
    route.params.projectId
      ? s.projects.items.find(p => p.id === route.params.projectId)
      : null,
  );
  
  const template = getTemplateById(route.params.templateId);
  const [video, setVideo] = useState<VideoAsset | null>(existing?.video ?? null);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);

  const draftProject = useMemo(() => {
    const base =
      existing ??
      createProjectFromTemplate(route.params.templateId, template?.name);
    return {
      ...base,
      video,
    };
  }, [existing, route.params.templateId, template?.name, video]);

  if (!template) {
    return (
      <View style={styles.root}>
        <Text style={styles.error}>Template not found.</Text>
      </View>
    );
  }

  const previewWidth = Dimensions.get('window').width - Spacing.lg * 2;

  const onPick = async () => {
    try {
      setBusy(true);
      const picked = await pickVideoFromGallery();
      if (picked) {
        setVideo(picked);
        setPlaying(false);
      }
    } catch (e) {
      Alert.alert('Import failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setBusy(false);
    }
  };

  const onContinue = async () => {
    if (!video) {
      Alert.alert('Video required', 'Please select a video from your gallery.');
      return;
    }
    try {
      setBusy(true);
      const project = {
        ...draftProject,
        video,
        updatedAt: new Date().toISOString(),
      };
      dispatch(upsertLocalProject(project));
      await dispatch(saveProject(project)).unwrap();
      navigation.replace('Editor', {projectId: project.id});
    } catch (e) {
      Alert.alert('Save failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.root, {paddingBottom: insets.bottom + 16}]}>
      <View style={styles.previewBlock}>
        <NewsFramePreview
          template={template}
          project={draftProject}
          width={previewWidth}
          playing={playing}
          muted={false}
        />
      </View>

      <View style={styles.panel}>
        <Text style={styles.title}>{template.name}</Text>
        <Text style={styles.subtitle}>
          Import an MP4/MOV clip. It will be placed inside the template video
          area. Landscape and portrait are supported.
        </Text>

        {video ? (
          <View style={styles.metaCard}>
            <Text style={styles.metaLabel}>Selected video</Text>
            <Text style={styles.metaValue} numberOfLines={1}>
              {video.fileName}
            </Text>
            <Text style={styles.metaSub}>
              {formatDuration(video.duration)} · {video.width}×{video.height}
            </Text>
            <View style={styles.row}>
              <AppButton
                title={playing ? 'Pause' : 'Play'}
                variant="secondary"
                onPress={() => setPlaying(p => !p)}
                style={styles.half}
              />
              <AppButton
                title="Replace"
                variant="ghost"
                onPress={onPick}
                loading={busy}
                style={styles.half}
              />
            </View>
          </View>
        ) : (
          <View style={styles.metaCard}>
            <Text style={styles.metaLabel}>No video selected</Text>
            <Text style={styles.metaSub}>
              Choose a clip from your device gallery to continue.
            </Text>
          </View>
        )}

        {!video ? (
          <AppButton title="Select Video" onPress={onPick} loading={busy} />
        ) : (
          <AppButton title="Open Editor" onPress={onContinue} loading={busy} />
        )}
      </View>

      {/* Hidden raw player probe keeps duration accurate on some devices */}
      {video?.uri ? (
        <Video
          source={{uri: video.uri}}
          style={styles.hidden}
          paused
          muted
          {...SAFE_VIDEO_PROPS}
          onLoad={meta => {
            if (meta.duration && (!video.duration || video.duration <= 0)) {
              setVideo({...video, duration: meta.duration});
            }
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  previewBlock: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  panel: {
    flex: 1,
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
  metaCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  metaLabel: {
    ...Typography.caption,
    color: Colors.textMuted,
    marginBottom: 4,
  },
  metaValue: {
    ...Typography.subtitle,
    color: Colors.textPrimary,
  },
  metaSub: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 4,
    marginBottom: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  half: {
    flex: 1,
  },
  error: {
    color: Colors.danger,
    padding: Spacing.lg,
  },
  hidden: {
    width: 1,
    height: 1,
    opacity: 0,
    position: 'absolute',
  },
});
