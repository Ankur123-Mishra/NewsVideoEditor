import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {FramePlayer} from '../../components/frameEditor/FramePlayer';
import {FramePickerSheet} from '../../components/frameEditor/FramePickerSheet';
import {AddMediaSheet} from '../../components/frameEditor/AddMediaSheet';
import {ExportQualitySheet} from '../../components/frameEditor/ExportQualitySheet';
import {
  HeadlineImageRenderer,
  type HeadlineImageRendererHandle,
} from '../../components/frameEditor/HeadlineImageRenderer';
import {SlotClipsCard} from '../../components/frameEditor/SlotClipsCard';
import {HeadlineSection} from '../../components/frameEditor/HeadlineSection';
import {CollapsibleCard} from '../../components/frameEditor/CollapsibleCard';
import {TransitionSection} from '../../components/frameEditor/TransitionSection';
import {PictureSection} from '../../components/frameEditor/PictureSection';
import {TimelineBar} from '../../components/frameEditor/TimelineBar';
import {StudioTabBar} from '../../components/frameEditor/StudioTabBar';
import {AudioPanel} from '../../components/frameEditor/AudioPanel';
import {NewsPanel} from '../../components/frameEditor/NewsPanel';
import {MusicPickerSheet} from '../../components/frameEditor/MusicPickerSheet';
import {StudioAudioLayer} from '../../components/frameEditor/StudioAudioLayer';
import {LayeredTemplatePlayer} from '../../components/templates/LayeredTemplatePlayer';
import {NewsFramePreview} from '../../components/templates/NewsFramePreview';
import {EditorPanels} from '../../components/editor/EditorPanels';
import {
  ExportCancelledError,
  cancelFrameExport,
  exportFrameVideo,
} from '../../services/rendering/frameExportService';
import {getFrame} from '../../frames/frames';
import {getTransitionLabel} from '../../frames/transitions';
import {getTemplateById} from '../../templates';
import {
  TEMPLATE_PHOTO_TIME,
  patchSlotClips,
  slotClipsOf,
  templateHasMedia,
  templateTimelineDuration,
} from '../../templates/slotClips';
import {useAppDispatch, useAppSelector} from '../../hooks/redux';
import {
  DEFAULT_AUDIO,
  DEFAULT_NEWS,
  addClips,
  addHeadline,
  clearSlot,
  hydrateFrameEditor,
  moveClip,
  removeClip,
  removeHeadline,
  resetFrameEditor,
  resetPictureColor,
  setActiveSlot,
  setAspect,
  setFrame,
  setHeadlineSeconds,
  setAudio,
  setNews,
  setPicture,
  toggleClipMute,
  setSelectedSection,
  setStudioTemplate,
  setTransition,
  updateClipDuration,
  updateClipPreview,
  updateHeadline,
} from '../../store/slices/frameEditorSlice';
import {
  clearFrameEditorState,
  loadFrameEditorState,
  saveFrameEditorState,
} from '../../services/storage/frameEditorStorage';
import {
  ensureStudioSounds,
  type StudioSoundFiles,
} from '../../services/audio/studioAudio';
import {pickMusicFromFiles} from '../../services/audio/pickMusic';
import {
  pickAudioFromFiles,
  startVoiceRecording,
  stopVoiceRecording,
} from '../../services/audio/audioStudio';
import {
  pickClipsFromGallery,
  recordClipWithCamera,
} from '../../services/gallery/mediaPicker';
import {
  preparePreviewAssets,
  setPreviewProcessingPaused,
} from '../../services/video/previewProxy';
import {fileExists} from '../../services/storage/fileStorage';
import {
  createProjectFromTemplate,
  loadProjects,
  saveProject,
  selectActiveProject,
  setActiveProject,
  upsertLocalProject,
} from '../../store/slices/projectsSlice';
import {setIsPlaying} from '../../store/slices/editorSlice';
import type {
  EditorProject,
  FrameAspect,
  FrameClip,
  FrameExportQuality,
  RootStackParamList,
  StudioSection,
  StudioTab,
  TemplateId,
  TransitionId,
} from '../../types';
import {Colors, Radii, Spacing} from '../../constants/theme';

const ASPECTS: {id: FrameAspect; label: string}[] = [
  {id: '16:9', label: '16:9'},
  {id: '9:16', label: '9:16'},
];

const SECTION_LABEL: Record<StudioSection, string> = {
  video: 'Video',
  headline: 'Headline',
  ticker: 'Ticker',
  logo: 'Logo',
  graphics: 'Graphics',
  background: 'Background',
};

type Nav = NativeStackNavigationProp<RootStackParamList, 'FrameEditor'>;
type Route = RouteProp<RootStackParamList, 'FrameEditor'>;

export function FrameEditorScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const {width: winW, height: winH} = useWindowDimensions();

  const editor = useAppSelector(s => s.frameEditor);
  const audio = {...DEFAULT_AUDIO, ...(editor.audio ?? {})};
  const news = {...DEFAULT_NEWS, ...(editor.news ?? {})};
  const isPlaying = useAppSelector(s => s.editor.isPlaying);
  const projectFromStore = useAppSelector(s => {
    const id = route.params?.projectId;
    if (id) {
      return s.projects.items.find(p => p.id === id) ?? selectActiveProject(s);
    }
    return selectActiveProject(s);
  });

  const frame = getFrame(editor.frameId);
  const template = editor.templateId
    ? getTemplateById(editor.templateId)
    : undefined;
  const isTemplate = editor.studioKind === 'template' && !!template;

  const [hydrated, setHydrated] = useState(false);
  const [framePickerOpen, setFramePickerOpen] = useState(false);
  const [addSlot, setAddSlot] = useState<number | null>(null);
  const [previewToken, setPreviewToken] = useState(0);
  const [busy, setBusy] = useState(false);
  const [qualityOpen, setQualityOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [classicTime, setClassicTime] = useState(0);
  const [activeTab, setActiveTab] = useState<StudioTab>('video');
  const [musicOpen, setMusicOpen] = useState(false);
  const [sounds, setSounds] = useState<StudioSoundFiles | null>(null);
  const [studioPlaying, setStudioPlaying] = useState(false);
  const [audioCue, setAudioCue] = useState<{
    id: number;
    kind: 'whoosh' | 'boom';
  } | null>(null);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [recordBusy, setRecordBusy] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const recordStartedAt = useRef<number | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const projectSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const renderer = useRef<HeadlineImageRendererHandle>(null);

  useEffect(() => {
    dispatch(loadProjects());
  }, [dispatch]);

  useEffect(() => {
    ensureStudioSounds()
      .then(setSounds)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!recordingVoice) {
      return;
    }
    const id = setInterval(() => {
      if (recordStartedAt.current) {
        setRecordSeconds((Date.now() - recordStartedAt.current) / 1000);
      }
    }, 250);
    return () => clearInterval(id);
  }, [recordingVoice]);

  // ---- autosave --------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    loadFrameEditorState()
      .then(saved => {
        if (!cancelled && saved) {
          dispatch(hydrateFrameEditor(saved));
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) {
          setHydrated(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
    }
    saveTimer.current = setTimeout(() => {
      saveFrameEditorState(editor).catch(() => undefined);
    }, 500);
    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
    };
  }, [editor, hydrated]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    const projectId = route.params?.projectId;
    if (!projectId) {
      return;
    }
    const found = projectFromStore;
    if (!found || found.id !== projectId) {
      return;
    }
    dispatch(setActiveProject(found.id));
    if (getTemplateById(found.templateId)) {
      dispatch(setStudioTemplate(found.templateId));
    }
  }, [dispatch, hydrated, projectFromStore, route.params?.projectId]);

  const templateProject: EditorProject | null = useMemo(() => {
    if (!isTemplate || !template) {
      return null;
    }
    if (projectFromStore?.templateId === template.id) {
      return projectFromStore;
    }
    return null;
  }, [isTemplate, projectFromStore, template]);

  useEffect(() => {
    if (!hydrated || !isTemplate || !template) {
      return;
    }
    if (projectFromStore?.templateId === template.id) {
      return;
    }
    const next = createProjectFromTemplate(template.id, template.name);
    dispatch(upsertLocalProject(next));
    dispatch(setActiveProject(next.id));
  }, [
    dispatch,
    hydrated,
    isTemplate,
    projectFromStore?.templateId,
    template,
  ]);

  useEffect(() => {
    if (!isTemplate || !templateProject) {
      return;
    }
    if (projectSaveTimer.current) {
      clearTimeout(projectSaveTimer.current);
    }
    projectSaveTimer.current = setTimeout(() => {
      dispatch(saveProject(templateProject)).catch(() => undefined);
    }, 700);
    return () => {
      if (projectSaveTimer.current) {
        clearTimeout(projectSaveTimer.current);
      }
    };
  }, [dispatch, isTemplate, templateProject]);

  const patchTemplateProject = (patch: Partial<EditorProject>) => {
    if (!templateProject) {
      return;
    }
    dispatch(
      upsertLocalProject({
        ...templateProject,
        ...patch,
        updatedAt: new Date().toISOString(),
      }),
    );
  };

  const patchTemplateSlotClips = (slot: number, clips: FrameClip[]) => {
    if (!templateProject || !template) {
      return;
    }
    patchTemplateProject(
      patchSlotClips(
        templateProject,
        slot,
        clips,
        template.videoSlotCount ?? 1,
      ),
    );
    dispatch(setActiveSlot(slot));
    dispatch(setSelectedSection('video'));
  };

  // ---- actions ---------------------------------------------------------
  const runPicker = useCallback(
    async (slot: number, picker: () => Promise<FrameClip[]>) => {
      // Let the sheet finish dismissing first (iOS can't stack modals).
      // Keep the paused preview on screen so the green frame slots stay covered.
      setBusy(true);
      setAddSlot(null);
      await new Promise<void>(resolve =>
        setTimeout(resolve, Platform.OS === 'ios' ? 400 : 80),
      );
      try {
        const clips = await picker();
        if (clips.length === 0) {
          return;
        }
        if (isTemplate) {
          const existing = templateProject
            ? slotClipsOf(templateProject, slot)
            : [];
          patchTemplateSlotClips(slot, [...existing, ...clips]);
          return;
        }
        dispatch(addClips({slot, clips}));
        dispatch(setActiveSlot(slot));
      } catch (e) {
        Alert.alert(
          'Could not add media',
          e instanceof Error ? e.message : 'Unknown error',
        );
      } finally {
        setBusy(false);
      }
    },
    // assignSlotVideo closes over current project; recreate when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dispatch, isTemplate, templateProject, template],
  );

  const onTemplateSlotPress = (slot: number) => {
    dispatch(setActiveSlot(slot));
    dispatch(setSelectedSection('video'));
    const clips = templateProject ? slotClipsOf(templateProject, slot) : [];
    if (clips.length === 0) {
      setAddSlot(slot);
    }
  };

  const onSlotPress = (slot: number) => {
    dispatch(setActiveSlot(slot));
    dispatch(setSelectedSection('video'));
    const clips = editor.clipsBySlot[String(slot)] ?? [];
    if (clips.length === 0) {
      setAddSlot(slot);
    }
  };

  const onSectionPress = (press: {section: StudioSection; slot?: number}) => {
    if (press.section === 'video') {
      onTemplateSlotPress(press.slot ?? 0);
      return;
    }
    dispatch(setSelectedSection(press.section));
    if (press.section === 'headline' || press.section === 'ticker') {
      setActiveTab('news');
      navigation.navigate('NewsTextEditor', {
        focus: press.section === 'ticker' ? 'ticker' : 'headline',
      });
    }
  };

  const onClipDuration = useCallback(
    (clipId: string, duration: number) => {
      dispatch(updateClipDuration({clipId, duration}));
    },
    [dispatch],
  );

  // Build a 720p-class preview proxy for heavy / 4K clips so three slots can
  // play together without the decoder dropping frames or blanking a slot.
  useEffect(() => {
    if (!hydrated || isTemplate) {
      return;
    }
    let cancelled = false;
    const clips = Object.values(editor.clipsBySlot).flat();
    (async () => {
      for (const clip of clips) {
        if (cancelled || clip.type !== 'video' || !clip.uri) {
          continue;
        }
        const hasPreview =
          !!clip.previewUri && (await fileExists(clip.previewUri));
        const hasPoster =
          !!clip.previewPoster && (await fileExists(clip.previewPoster));
        if (hasPreview && hasPoster) {
          continue;
        }
        try {
          const assets = await preparePreviewAssets(clip.uri);
          if (cancelled) {
            return;
          }
          if (assets.previewUri || assets.previewPoster) {
            dispatch(
              updateClipPreview({
                clipId: clip.id,
                previewUri: assets.previewUri,
                previewPoster: assets.previewPoster,
              }),
            );
          }
        } catch {
          // Preview still plays the original file if the proxy fails.
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dispatch, editor.clipsBySlot, hydrated, isTemplate]);

  const onSelectTransition = (id: TransitionId) => {
    dispatch(setTransition(id));
    setPreviewToken(t => t + 1);
  };

  const onNewVideo = () => {
    Alert.alert(
      'Start a new video?',
      'This clears all clips and settings in the editor.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Start new',
          style: 'destructive',
          onPress: () => {
            dispatch(resetFrameEditor());
            clearFrameEditorState().catch(() => undefined);
          },
        },
      ],
    );
  };

  const hasClips = Object.values(editor.clipsBySlot).some(
    list => list.length > 0,
  );
  const templateHasVideo = templateHasMedia(templateProject);

  /** Video-frame export stays on this screen. Custom templates use Export. */
  const openExport = async () => {
    if (isTemplate) {
      if (!templateHasVideo || !templateProject) {
        Alert.alert(
          'Add a video first',
          'Tap a video slot on the frame and add at least one clip before exporting.',
        );
        return;
      }
      dispatch(upsertLocalProject(templateProject));
      await dispatch(saveProject(templateProject)).unwrap();
      navigation.navigate('Export', {projectId: templateProject.id});
      return;
    }
    if (!hasClips) {
      Alert.alert(
        'Add a video first',
        'Add at least one video or photo to a frame slot before exporting.',
      );
      return;
    }
    setQualityOpen(true);
  };

  const startExport = async (quality: FrameExportQuality) => {
    if (exporting) {
      return;
    }
    setExporting(true);
    setProgress(0);
    setStage('Preparing…');
    setPreviewProcessingPaused(true);
    // Drop preview decoders first so FFmpeg is the only process reading clips.
    await new Promise<void>(resolve => setTimeout(resolve, 80));
    try {
      const result = await exportFrameVideo({
        state: editor,
        quality,
        renderHeadline: spec => {
          if (!renderer.current) {
            return Promise.reject(new Error('Headline renderer is not ready.'));
          }
          return renderer.current.render(spec);
        },
        onProgress: setProgress,
        onStage: setStage,
      });
      setQualityOpen(false);
      Alert.alert(
        'Export complete',
        `Your ${result.quality} video (${result.width}×${result.height}) was saved to your gallery.`,
      );
    } catch (e) {
      if (!(e instanceof ExportCancelledError)) {
        Alert.alert(
          'Export failed',
          e instanceof Error ? e.message : 'Unknown error',
        );
      }
    } finally {
      setPreviewProcessingPaused(false);
      setExporting(false);
    }
  };

  const onCancelExport = () => {
    cancelFrameExport().catch(() => undefined);
  };

  const cameraThenAssign = async (slot: number) => {
    return runPicker(slot, recordClipWithCamera);
  };

  // ---- layout ----------------------------------------------------------
  const studioChrome = activeTab === 'video';
  const previewMaxWidth = winW - Spacing.lg * 2;
  const previewMaxHeight = Math.max(
    180,
    Math.min(
      winH *
        (studioChrome
          ? editor.aspect === '9:16' && !isTemplate
            ? 0.42
            : 0.34
          : 0.4),
      studioChrome ? 420 : 480,
    ),
  );

  const frameLabel = isTemplate ? template?.name ?? 'Template' : frame.name;
  const templatePreviewPlaying =
    isPlaying &&
    !framePickerOpen &&
    addSlot === null &&
    !busy &&
    !qualityOpen &&
    !exporting &&
    !musicOpen &&
    !recordingVoice;

  useEffect(() => {
    if (
      !isTemplate ||
      template?.renderMode === 'layered' ||
      !templatePreviewPlaying ||
      !templateProject ||
      !template
    ) {
      return;
    }
    const duration = Math.max(
      templateTimelineDuration(
        templateProject,
        template.videoSlotCount ?? 1,
        editor.picture.photoTime || TEMPLATE_PHOTO_TIME,
      ),
      15,
    );
    const id = setInterval(() => {
      setClassicTime(current => {
        const next = current + 0.25;
        return next >= duration ? 0 : next;
      });
    }, 250);
    return () => clearInterval(id);
  }, [
    editor.picture.photoTime,
    isTemplate,
    template,
    templatePreviewPlaying,
    templateProject,
  ]);

  const headlineText = isTemplate
    ? templateProject?.headlines.main.text ?? ''
    : editor.headlines.top.map(h => h.text).join('\n');
  const tickerText = isTemplate
    ? templateProject?.ticker.messages.map(m => m.text).join('\n') ?? ''
    : editor.headlines.bottom.map(h => h.text).join('\n');

  const applyNewsPatch = (patch: Parameters<typeof setNews>[0]) => {
    dispatch(setNews(patch));
    if (!isTemplate || !templateProject) {
      return;
    }
    const next = {...news, ...patch};
    patchTemplateProject({
      headlines: {
        ...templateProject.headlines,
        location: {
          ...templateProject.headlines.location,
          text: next.locationText || templateProject.headlines.location.text,
          visible: next.locationEnabled,
        },
        secondary: {
          ...templateProject.headlines.secondary,
          text: next.labelRight || templateProject.headlines.secondary.text,
        },
      },
      ticker: {
        ...templateProject.ticker,
        visible: next.scrollerEnabled,
        speed: next.scrollerSpeed,
      },
      graphics: {
        ...templateProject.graphics,
        breakingText: next.labelLeft || templateProject.graphics.breakingText,
        showBreakingBanner: next.showTopLabel !== false,
      },
      logo: next.reporterPhotoUri
        ? {
            ...templateProject.logo,
            uri: next.reporterPhotoUri,
            localPath: next.reporterPhotoUri,
            visible: next.reporterEnabled,
          }
        : templateProject.logo,
    });
  };

  const importMusic = async () => {
    setMusicOpen(false);
    const picked = await pickMusicFromFiles();
    if (picked) {
      dispatch(setAudio({musicUri: picked.uri, musicName: picked.name}));
    }
  };

  const attachAudio = (
    picked: {uri: string; name: string},
    source: 'record' | 'file',
  ) => {
    dispatch(
      setAudio({
        attachedUri: picked.uri,
        attachedName: picked.name,
        attachedSource: source,
      }),
    );
  };

  const onRecordVoice = async () => {
    if (recordBusy) {
      return;
    }
    setRecordBusy(true);
    try {
      if (!recordingVoice) {
        dispatch(setIsPlaying(false));
        setStudioPlaying(false);
        await startVoiceRecording();
        recordStartedAt.current = Date.now();
        setRecordSeconds(0);
        setRecordingVoice(true);
        return;
      }
      const recorded = await stopVoiceRecording();
      setRecordingVoice(false);
      recordStartedAt.current = null;
      attachAudio(recorded, 'record');
    } catch (e) {
      setRecordingVoice(false);
      recordStartedAt.current = null;
      Alert.alert(
        recordingVoice ? 'Could not save recording' : 'Could not start recording',
        e instanceof Error ? e.message : 'Please try again.',
      );
    } finally {
      setRecordBusy(false);
    }
  };

  const onPickAudioFile = async () => {
    if (recordingVoice || recordBusy) {
      return;
    }
    const picked = await pickAudioFromFiles();
    if (picked) {
      attachAudio(picked, 'file');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.root}>
      {/* Capture helper sits at the window top. The opaque screen layer below
          covers it, including the status-bar inset, so export never shows the
          headline in the system bar on older Android phones. */}
      <HeadlineImageRenderer ref={renderer} />

      <View
        style={[
          styles.screen,
          {paddingTop: insets.top},
        ]}>
        {studioChrome ? (
        <View style={styles.topBar}>
          <Pressable onPress={onNewVideo} hitSlop={10} style={styles.topSide}>
            <Text style={styles.topMuted}>New</Text>
          </Pressable>
          <View style={styles.titleWrap}>
            <View style={styles.titleDot} />
            <Text style={styles.screenTitle}>Studio</Text>
          </View>
          <Pressable onPress={openExport} style={styles.exportPill}>
            <Text style={styles.exportPillText}>Export</Text>
          </Pressable>
        </View>
        ) : (
          <View style={styles.studioPad} />
        )}

        {studioChrome ? (
        <View style={styles.toolsRow}>
          <Pressable
            style={styles.frameBtn}
            onPress={() => setFramePickerOpen(true)}>
            <View style={styles.frameSwatch} />
            <View style={styles.frameBtnCopy}>
              <Text style={styles.frameBtnLabel}>FRAME</Text>
              <Text style={styles.frameBtnValue} numberOfLines={1}>
                {frameLabel}
              </Text>
            </View>
            <Text style={styles.frameBtnChevron}>›</Text>
          </Pressable>

          {!isTemplate ? (
            <View style={styles.aspectGroup}>
              {ASPECTS.map(a => {
                const active = editor.aspect === a.id;
                return (
                  <Pressable
                    key={a.id}
                    onPress={() => dispatch(setAspect(a.id))}
                    style={[styles.aspectBtn, active && styles.aspectBtnActive]}>
                    <View
                      style={[
                        styles.aspectIcon,
                        a.id === '16:9' ? styles.iconWide : styles.iconTall,
                        active && styles.aspectIconActive,
                      ]}
                    />
                    <Text
                      style={[
                        styles.aspectText,
                        active && styles.aspectTextActive,
                      ]}>
                      {a.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <Pressable
              onPress={() => navigation.navigate('Projects')}
              style={styles.newBtn}>
              <Text style={styles.newBtnText}>Projects</Text>
            </Pressable>
          )}
        </View>
        ) : null}

        <View style={styles.playerWrap}>
          {isTemplate ? (
            template && templateProject ? (
              template.renderMode === 'layered' ? (
                <LayeredTemplatePlayer
                  template={template}
                  project={templateProject}
                  width={previewMaxWidth}
                  playing={templatePreviewPlaying}
                  onPlayingChange={playing => {
                    dispatch(setIsPlaying(playing));
                    setStudioPlaying(playing);
                    if (playing) {
                      setAudioCue({id: Date.now(), kind: 'boom'});
                    }
                  }}
                  muted={false}
                  clipVolume={
                    audio.clipsVolume * audio.anchorsVolume
                  }
                  bytesVolume={audio.bytesVolume}
                  headlineSeconds={editor.headlineSeconds}
                  headlineMotion={news.headlineMotion}
                  news={news}
                  onNewsChange={applyNewsPatch}
                  photoTime={editor.picture.photoTime || TEMPLATE_PHOTO_TIME}
                  autoPlay
                  interactive
                  activeSlot={editor.activeSlot}
                  selectedSection={editor.selectedSection}
                  onSectionPress={onSectionPress}
                />
              ) : (
                <>
                  <NewsFramePreview
                    template={template}
                    project={templateProject}
                    width={previewMaxWidth}
                    playing={templatePreviewPlaying}
                    muted={false}
                    clipVolume={
                      audio.clipsVolume * audio.anchorsVolume
                    }
                    bytesVolume={audio.bytesVolume}
                    headlineSeconds={editor.headlineSeconds}
                    previewTime={classicTime}
                    photoTime={editor.picture.photoTime || TEMPLATE_PHOTO_TIME}
                    interactive
                    activeSlot={editor.activeSlot}
                    selectedSection={editor.selectedSection}
                    onSectionPress={onSectionPress}
                  />
                  <View style={styles.classicTransport}>
                    <TimelineBar
                      playing={templatePreviewPlaying}
                      time={classicTime}
                      duration={Math.max(
                        templateTimelineDuration(
                          templateProject,
                          template.videoSlotCount ?? 1,
                          editor.picture.photoTime || TEMPLATE_PHOTO_TIME,
                        ),
                        15,
                      )}
                      onTogglePlay={() => {
                        const next = !isPlaying;
                        dispatch(setIsPlaying(next));
                        setStudioPlaying(next);
                        if (next) {
                          setAudioCue({id: Date.now(), kind: 'boom'});
                        }
                      }}
                      onSeek={setClassicTime}
                      onSeekEnd={setClassicTime}
                    />
                  </View>
                </>
              )
            ) : (
              <Text style={styles.loadingFrame}>Loading frame…</Text>
            )
          ) : (
            <FramePlayer
              frame={frame}
              aspect={editor.aspect}
              clipsBySlot={editor.clipsBySlot}
              activeSlot={editor.activeSlot}
              transition={editor.transition}
              picture={editor.picture}
              headlines={editor.headlines}
              headlineSeconds={editor.headlineSeconds}
              previewToken={previewToken}
              maxWidth={previewMaxWidth}
              maxHeight={previewMaxHeight}
              onSlotPress={onSlotPress}
              onClipDuration={onClipDuration}
              selectedSection={editor.selectedSection}
              onHeadlinePress={position => {
                const ticker = position === 'bottom';
                dispatch(setSelectedSection(ticker ? 'ticker' : 'headline'));
                setActiveTab('news');
                navigation.navigate('NewsTextEditor', {
                  focus: ticker ? 'ticker' : 'headline',
                });
              }}
              clipVolume={audio.clipsVolume * audio.anchorsVolume}
              bytesVolume={audio.bytesVolume}
              headlineMotion={news.headlineMotion}
              news={news}
              onNewsChange={applyNewsPatch}
              onPlayingChange={setStudioPlaying}
              onAudioCue={kind => setAudioCue({id: Date.now(), kind})}
              forcePaused={
                qualityOpen ||
                framePickerOpen ||
                exporting ||
                addSlot !== null ||
                busy ||
                musicOpen ||
                recordingVoice
              }
            />
          )}
        </View>

        {activeTab === 'video' ? (
          <Text style={styles.editHint}>
            Tap a section on the frame to edit ·{' '}
            {SECTION_LABEL[editor.selectedSection]}
          </Text>
        ) : null}

        <ScrollView
          style={styles.scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {activeTab === 'audio' ? (
            <AudioPanel
              audio={audio}
              recording={recordingVoice}
              recordSeconds={recordSeconds}
              recordBusy={recordBusy}
              onChange={patch => dispatch(setAudio(patch))}
              onRecord={onRecordVoice}
              onPickFile={onPickAudioFile}
              onRemoveAttached={() =>
                dispatch(
                  setAudio({
                    attachedUri: null,
                    attachedName: '',
                    attachedSource: null,
                  }),
                )
              }
              onAddMusic={() => setMusicOpen(true)}
              onPickNewsMusic={() => setMusicOpen(true)}
              onRemoveMusic={() =>
                dispatch(setAudio({musicUri: null, musicName: ''}))
              }
            />
          ) : activeTab === 'news' ? (
            <NewsPanel
              headlineText={headlineText}
              tickerText={tickerText}
              news={news}
              headlineSeconds={editor.headlineSeconds}
              onOpenEditor={focus =>
                navigation.navigate('NewsTextEditor', {focus})
              }
              onNewsChange={applyNewsPatch}
              onSecondsChange={sec => dispatch(setHeadlineSeconds(sec))}
            />
          ) : isTemplate && template && templateProject ? (
            <>
              {editor.selectedSection === 'video' ? (
                <>
                  <Text style={styles.sectionLabel}>Timeline clips</Text>
                  {Array.from(
                    {length: template.videoSlotCount ?? 1},
                    (_, slot) => (
                      <SlotClipsCard
                        key={`tpl_slot_${slot}`}
                        slotIndex={slot}
                        slotCount={template.videoSlotCount ?? 1}
                        clips={slotClipsOf(templateProject, slot)}
                        photoTime={
                          editor.picture.photoTime || TEMPLATE_PHOTO_TIME
                        }
                        active={
                          editor.selectedSection === 'video' &&
                          editor.activeSlot === slot
                        }
                        onActivate={() => {
                          dispatch(setActiveSlot(slot));
                          dispatch(setSelectedSection('video'));
                        }}
                        onAdd={() => {
                          dispatch(setActiveSlot(slot));
                          dispatch(setSelectedSection('video'));
                          setAddSlot(slot);
                        }}
                        onRemove={clipId =>
                          patchTemplateSlotClips(
                            slot,
                            slotClipsOf(templateProject, slot).filter(
                              clip => clip.id !== clipId,
                            ),
                          )
                        }
                        onMove={(clipId, direction) => {
                          const list = [...slotClipsOf(templateProject, slot)];
                          const from = list.findIndex(c => c.id === clipId);
                          const to = from + direction;
                          if (from < 0 || to < 0 || to >= list.length) {
                            return;
                          }
                          const [item] = list.splice(from, 1);
                          list.splice(to, 0, item);
                          patchTemplateSlotClips(slot, list);
                        }}
                        onClear={() => patchTemplateSlotClips(slot, [])}
                        onToggleMute={clipId =>
                          patchTemplateSlotClips(
                            slot,
                            slotClipsOf(templateProject, slot).map(clip =>
                              clip.id === clipId
                                ? {...clip, muted: !clip.muted}
                                : clip,
                            ),
                          )
                        }
                      />
                    ),
                  )}
                  <View style={styles.panelCard}>
                    <EditorPanels
                      tool="video"
                      project={templateProject}
                      onChange={patchTemplateProject}
                      isPlaying={isPlaying}
                      onTogglePlay={() => dispatch(setIsPlaying(!isPlaying))}
                    />
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.sectionLabel}>
                    {SECTION_LABEL[editor.selectedSection]}
                  </Text>
                  <View style={styles.panelCard}>
                    <EditorPanels
                      tool={editor.selectedSection}
                      project={templateProject}
                      onChange={patchTemplateProject}
                      isPlaying={isPlaying}
                      onTogglePlay={() => dispatch(setIsPlaying(!isPlaying))}
                    />
                  </View>
                </>
              )}
            </>
          ) : (
            <>
              {editor.selectedSection === 'headline' ? (
                <>
                  <Text style={styles.sectionLabel}>Headlines</Text>
                  <HeadlineSection
                    headlines={editor.headlines}
                    seconds={editor.headlineSeconds}
                    onAdd={(position, id) =>
                      dispatch(addHeadline({position, id}))
                    }
                    onChange={(position, id, text) =>
                      dispatch(updateHeadline({position, id, text}))
                    }
                    onRemove={(position, id) =>
                      dispatch(removeHeadline({position, id}))
                    }
                    onSecondsChange={sec => dispatch(setHeadlineSeconds(sec))}
                  />
                </>
              ) : null}

              <Text style={styles.sectionLabel}>Timeline clips</Text>
              {frame.slots.map((_, slot) => (
                <SlotClipsCard
                  key={`${frame.id}_${slot}`}
                  slotIndex={slot}
                  slotCount={frame.slots.length}
                  clips={editor.clipsBySlot[String(slot)] ?? []}
                  photoTime={editor.picture.photoTime}
                  active={
                    editor.selectedSection === 'video' &&
                    editor.activeSlot === slot
                  }
                  onActivate={() => {
                    dispatch(setActiveSlot(slot));
                    dispatch(setSelectedSection('video'));
                  }}
                  onAdd={() => {
                    dispatch(setActiveSlot(slot));
                    dispatch(setSelectedSection('video'));
                    setAddSlot(slot);
                  }}
                  onRemove={clipId => dispatch(removeClip({slot, clipId}))}
                  onMove={(clipId, direction) =>
                    dispatch(moveClip({slot, clipId, direction}))
                  }
                  onClear={() => dispatch(clearSlot(slot))}
                  onToggleMute={clipId => dispatch(toggleClipMute({clipId}))}
                />
              ))}

              {editor.selectedSection !== 'headline' ? (
                <>
                  <Text style={styles.sectionLabel}>Graphics</Text>
                  <HeadlineSection
                    headlines={editor.headlines}
                    seconds={editor.headlineSeconds}
                    onAdd={(position, id) =>
                      dispatch(addHeadline({position, id}))
                    }
                    onChange={(position, id, text) =>
                      dispatch(updateHeadline({position, id, text}))
                    }
                    onRemove={(position, id) =>
                      dispatch(removeHeadline({position, id}))
                    }
                    onSecondsChange={sec => dispatch(setHeadlineSeconds(sec))}
                  />
                </>
              ) : null}

              <Text style={styles.sectionLabel}>Adjust</Text>
              <CollapsibleCard
                title="Transition"
                value={getTransitionLabel(editor.transition)}>
                <TransitionSection
                  selected={editor.transition}
                  onSelect={onSelectTransition}
                />
              </CollapsibleCard>

              <CollapsibleCard title="Picture">
                <PictureSection
                  picture={editor.picture}
                  onChange={patch => dispatch(setPicture(patch))}
                  onResetColor={() => dispatch(resetPictureColor())}
                />
              </CollapsibleCard>
            </>
          )}

          <Text style={styles.autosave}>Autosaved · New clears this project</Text>
          <Pressable onPress={onNewVideo}>
            <Text style={styles.newLink}>Start new</Text>
          </Pressable>

          {busy ? <Text style={styles.busy}>Adding media…</Text> : null}
          <View style={{height: 24}} />
        </ScrollView>

        {activeTab === 'video' ? (
          <View style={styles.actionBar}>
            <Pressable
              style={[styles.actionBtn, styles.exportBtn]}
              onPress={openExport}>
              <Text style={styles.exportBtnText}>
                {exporting ? 'Exporting…' : 'Export video'}
              </Text>
            </Pressable>
          </View>
        ) : null}

        <View style={{paddingBottom: insets.bottom}}>
          <StudioTabBar active={activeTab} onChange={setActiveTab} />
        </View>

        <StudioAudioLayer
          playing={
            (isTemplate ? templatePreviewPlaying : studioPlaying) &&
            !qualityOpen &&
            !exporting &&
            !recordingVoice
          }
          audio={audio}
          whooshUri={sounds?.whoosh ?? ''}
          boomUri={sounds?.boom ?? ''}
          cue={audioCue}
        />

        <MusicPickerSheet
          visible={musicOpen}
          selectedUri={audio.musicUri}
          trackUris={sounds?.tracks ?? {}}
          onSelectBuiltin={(_id, name, uri) => {
            dispatch(setAudio({musicUri: uri, musicName: name}));
            setMusicOpen(false);
          }}
          onImport={importMusic}
          onClose={() => setMusicOpen(false)}
        />

        <FramePickerSheet
          visible={framePickerOpen}
          studioKind={editor.studioKind}
          selectedFrame={editor.frameId}
          selectedTemplate={editor.templateId}
          onSelectFrame={id => dispatch(setFrame(id))}
          onSelectTemplate={(id: TemplateId) => {
            dispatch(setStudioTemplate(id));
            const existing =
              projectFromStore?.templateId === id ? projectFromStore : null;
            const next =
              existing ??
              createProjectFromTemplate(id, getTemplateById(id)?.name);
            dispatch(upsertLocalProject(next));
            dispatch(setActiveProject(next.id));
          }}
          onClose={() => setFramePickerOpen(false)}
        />

        <AddMediaSheet
          visible={addSlot !== null}
          onClose={() => setAddSlot(null)}
          onGallery={() =>
            addSlot !== null && runPicker(addSlot, pickClipsFromGallery)
          }
          onCamera={() => addSlot !== null && cameraThenAssign(addSlot)}
        />

        <ExportQualitySheet
          visible={qualityOpen}
          aspect={editor.aspect}
          frameAspectRatio={frame.aspectRatio}
          exporting={exporting}
          progress={progress}
          stage={stage}
          onExport={startExport}
          onCancelExport={onCancelExport}
          onClose={() => {
            if (!exporting) {
              setQualityOpen(false);
            }
          }}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#07090E',
  },
  screen: {
    flex: 1,
    backgroundColor: '#07090E',
    zIndex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  topSide: {
    minWidth: 72,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.accentSoft,
  },
  screenTitle: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  topMuted: {
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  exportPill: {
    minWidth: 72,
    alignItems: 'center',
    backgroundColor: 'rgba(225,29,46,0.16)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,77,94,0.4)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  exportPillText: {
    color: Colors.accentSoft,
    fontSize: 13,
    fontWeight: '700',
  },
  toolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  frameBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#12151C',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  frameSwatch: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Colors.accent,
    opacity: 0.9,
  },
  frameBtnCopy: {
    flex: 1,
  },
  frameBtnLabel: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 1,
  },
  frameBtnValue: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  frameBtnChevron: {
    color: Colors.textMuted,
    fontSize: 22,
    fontWeight: '300',
  },
  aspectGroup: {
    flexDirection: 'row',
    backgroundColor: '#12151C',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  aspectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 10,
    borderRadius: 9,
  },
  aspectBtnActive: {
    backgroundColor: 'rgba(225,29,46,0.18)',
  },
  aspectIcon: {
    borderWidth: 1.5,
    borderColor: Colors.textMuted,
    borderRadius: 1,
  },
  iconWide: {width: 14, height: 9},
  iconTall: {width: 9, height: 14},
  aspectIconActive: {
    borderColor: Colors.accentSoft,
  },
  aspectText: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  aspectTextActive: {
    color: Colors.accentSoft,
  },
  newBtn: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#12151C',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newBtnText: {
    color: Colors.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  playerWrap: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
    alignItems: 'center',
  },
  classicTransport: {
    width: '100%',
    marginTop: 10,
  },
  editHint: {
    color: Colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginBottom: 6,
  },
  loadingFrame: {
    color: Colors.textMuted,
    paddingVertical: 40,
  },
  studioPad: {
    height: 8,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xs,
  },
  sectionLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 6,
  },
  autosave: {
    color: Colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: Spacing.md,
    marginBottom: 4,
    opacity: 0.8,
  },
  newLink: {
    color: Colors.accentSoft,
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  actionBar: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.06)',
    backgroundColor: '#0A0C12',
  },
  actionBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBtn: {
    flex: 0.85,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  previewBtnText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  exportBtn: {
    flex: 1,
    backgroundColor: Colors.accent,
    shadowColor: '#E11D2E',
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 6,
  },
  exportBtnText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  busy: {
    color: Colors.accentSoft,
    textAlign: 'center',
    fontSize: 13,
    marginTop: Spacing.sm,
  },
  slotCard: {
    backgroundColor: '#12151C',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  slotCardActive: {
    borderColor: 'rgba(255,77,94,0.4)',
    backgroundColor: '#161A24',
  },
  slotTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  slotSub: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 4,
    marginBottom: Spacing.sm,
  },
  slotAdd: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,77,94,0.35)',
    backgroundColor: 'rgba(225,29,46,0.1)',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  slotAddText: {
    color: Colors.accentSoft,
    fontSize: 13,
    fontWeight: '700',
  },
  panelCard: {
    height: 380,
    backgroundColor: '#12151C',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
});
