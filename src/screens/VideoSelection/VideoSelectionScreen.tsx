import React, {useMemo, useState} from 'react';
import {
  Alert,
  Dimensions,
  ScrollView,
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
import {LayeredTemplatePlayer} from '../../components/templates/LayeredTemplatePlayer';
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
  const slotCount = template?.videoSlotCount ?? 1;

  const [slotVideos, setSlotVideos] = useState<(VideoAsset | null)[]>(() => {
    if (existing?.slotVideos?.length) {
      return [...existing.slotVideos];
    }
    if (existing?.video) {
      return [existing.video, ...Array.from({length: Math.max(0, slotCount - 1)}, () => null)];
    }
    return Array.from({length: slotCount}, () => null);
  });
  const [playing, setPlaying] = useState(true);
  const [busy, setBusy] = useState(false);
  const [activeSlot, setActiveSlot] = useState(0);

  const draftProject = useMemo(() => {
    const base =
      existing ??
      createProjectFromTemplate(route.params.templateId, template?.name);
    const primary = slotVideos[0] ?? null;
    return {
      ...base,
      video: primary,
      slotVideos,
    };
  }, [existing, route.params.templateId, template?.name, slotVideos]);

  if (!template) {
    return (
      <View style={styles.root}>
        <Text style={styles.error}>Template not found.</Text>
      </View>
    );
  }

  const previewWidth = Dimensions.get('window').width - Spacing.lg * 2;
  const filledCount = slotVideos.filter(Boolean).length;
  const allRequiredFilled = filledCount >= Math.min(slotCount, 1);
  const activeVideo = slotVideos[activeSlot];

  const onPickSlot = async (slot: number) => {
    try {
      setBusy(true);
      const picked = await pickVideoFromGallery();
      if (picked) {
        setSlotVideos(prev => {
          const next = [...prev];
          while (next.length < slotCount) {
            next.push(null);
          } 
          next[slot] = picked;
          return next;
        });
        setActiveSlot(slot);
        setPlaying(false);
      }
    } catch (e) {
      Alert.alert('Import failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setBusy(false);
    }
  };

  const onContinue = async () => {
    if (!allRequiredFilled) {
      Alert.alert(
        'Video required',
        slotCount > 1
          ? 'Please add at least video 1. You can fill video 2 in the editor.'
          : 'Please select a video from your gallery.',
      );
      return;
    }
    try {
      setBusy(true);
      const project = {
        ...draftProject,
        video: slotVideos[0] ?? null,
        slotVideos,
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
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.previewBlock}>
          {template.renderMode === 'layered' ? (
            <LayeredTemplatePlayer
              template={template}
              project={draftProject}
              width={previewWidth}
              playing={playing}
              onPlayingChange={setPlaying}
              muted={false}
              autoPlay
            />
          ) : (
            <NewsFramePreview
              template={template}
              project={draftProject}
              width={previewWidth}
              playing={playing}
              muted={false}
            />
          )}
        </View>

        <Text style={styles.title}>{template.name}</Text>
        <Text style={styles.subtitle}>
          {slotCount > 1
            ? `Is template me ${slotCount} video slots hain. Har slot me gallery se clip set karein.`
            : 'Import an MP4/MOV clip. It will be placed inside the template video area.'}
        </Text>

        {Array.from({length: slotCount}, (_, slot) => {
          const video = slotVideos[slot];
          return (
            <View key={`slot_${slot}`} style={styles.metaCard}>
              <Text style={styles.metaLabel}>Video {slot + 1}</Text>
              {video ? (
                <>
                  <Text style={styles.metaValue} numberOfLines={1}>
                    {video.fileName}
                  </Text>
                  <Text style={styles.metaSub}>
                    {formatDuration(video.duration)} · {video.width}×{video.height}
                  </Text>
                  <View style={styles.row}>
                    <AppButton
                      title={playing && activeSlot === slot ? 'Pause' : 'Play'}
                      variant="secondary"
                      onPress={() => {
                        setActiveSlot(slot);
                        setPlaying(p => (activeSlot === slot ? !p : true));
                      }}
                      style={styles.half}
                    />
                    <AppButton
                      title="Replace"
                      variant="ghost"
                      onPress={() => onPickSlot(slot)}
                      loading={busy}
                      style={styles.half}
                    />
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.metaSub}>
                    {slot === 0
                      ? 'Required — gallery se clip choose karein.'
                      : 'Optional abhi — editor me bhi add kar sakte ho.'}
                  </Text>
                  <AppButton
                    title={`Select Video ${slot + 1}`}
                    onPress={() => onPickSlot(slot)}
                    loading={busy}
                  />
                </>
              )}
            </View>
          );
        })}

        <AppButton
          title="Open Editor"
          onPress={onContinue}
          loading={busy}
          disabled={!allRequiredFilled}
        />
      </ScrollView>

      {activeVideo?.uri ? (
        <Video
          source={{uri: activeVideo.uri}}
          style={styles.hidden}
          paused
          muted
          {...SAFE_VIDEO_PROPS}
          onLoad={meta => {
            if (meta.duration && (!activeVideo.duration || activeVideo.duration <= 0)) {
              setSlotVideos(prev => {
                const next = [...prev];
                const cur = next[activeSlot];
                if (cur) {
                  next[activeSlot] = {...cur, duration: meta.duration};
                }
                return next;
              });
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
  scroll: {
    paddingBottom: Spacing.xl,
  },
  previewBlock: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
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
