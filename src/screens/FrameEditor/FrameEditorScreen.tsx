import React, {useCallback, useEffect, useRef, useState} from 'react';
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
import {
  ExportCancelledError,
  cancelFrameExport,
  exportFrameVideo,
} from '../../services/rendering/frameExportService';
import {getFrame} from '../../frames/frames';
import {getTransitionLabel} from '../../frames/transitions';
import {useAppDispatch, useAppSelector} from '../../hooks/redux';
import {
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
  setPicture,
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
  pickClipsFromGallery,
  recordClipWithCamera,
} from '../../services/gallery/mediaPicker';
import {
  preparePreviewAssets,
  setPreviewProcessingPaused,
} from '../../services/video/previewProxy';
import {fileExists} from '../../services/storage/fileStorage';
import type {
  FrameAspect,
  FrameClip,
  FrameExportQuality,
  TransitionId,
} from '../../types';
import {Colors, Radii, Spacing} from '../../constants/theme';

const ASPECTS: {id: FrameAspect; label: string}[] = [
  {id: '16:9', label: '16:9'},
  {id: '9:16', label: '9:16'},
];

export function FrameEditorScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const {width: winW, height: winH} = useWindowDimensions();

  const editor = useAppSelector(s => s.frameEditor);
  const frame = getFrame(editor.frameId);

  const [hydrated, setHydrated] = useState(false);
  const [framePickerOpen, setFramePickerOpen] = useState(false);
  const [addSlot, setAddSlot] = useState<number | null>(null);
  const [previewToken, setPreviewToken] = useState(0);
  const [busy, setBusy] = useState(false);
  const [qualityOpen, setQualityOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const renderer = useRef<HeadlineImageRendererHandle>(null);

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
        if (clips.length > 0) {
          dispatch(addClips({slot, clips}));
          dispatch(setActiveSlot(slot));
        }
      } catch (e) {
        Alert.alert(
          'Could not add media',
          e instanceof Error ? e.message : 'Unknown error',
        );
      } finally {
        setBusy(false);
      }
    },
    [dispatch],
  );

  const onSlotPress = (slot: number) => {
    dispatch(setActiveSlot(slot));
    const clips = editor.clipsBySlot[String(slot)] ?? [];
    if (clips.length === 0) {
      setAddSlot(slot);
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
    if (!hydrated) {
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
  }, [dispatch, editor.clipsBySlot, hydrated]);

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

  /** Opens the export quality modal. */
  const openExport = () => {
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

  // ---- layout ----------------------------------------------------------
  const previewMaxWidth = winW - Spacing.lg * 2;
  const previewMaxHeight = Math.max(
    180,
    Math.min(winH * (editor.aspect === '9:16' ? 0.42 : 0.34), 420),
  );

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
          {paddingTop: insets.top, paddingBottom: insets.bottom},
        ]}>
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

      <View style={styles.toolsRow}>
        <Pressable
          style={styles.frameBtn}
          onPress={() => setFramePickerOpen(true)}>
          <View style={styles.frameSwatch} />
          <View style={styles.frameBtnCopy}>
            <Text style={styles.frameBtnLabel}>FRAME</Text>
            <Text style={styles.frameBtnValue} numberOfLines={1}>
              {frame.name}
            </Text>
          </View>
          <Text style={styles.frameBtnChevron}>›</Text>
        </Pressable>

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
                  style={[styles.aspectText, active && styles.aspectTextActive]}>
                  {a.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.playerWrap}>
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
          forcePaused={
            qualityOpen ||
            framePickerOpen ||
            exporting ||
            addSlot !== null ||
            busy
          }
        />
      </View>

      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionLabel}>Timeline clips</Text>
        {frame.slots.map((_, slot) => (
          <SlotClipsCard
            key={`${frame.id}_${slot}`}
            slotIndex={slot}
            slotCount={frame.slots.length}
            clips={editor.clipsBySlot[String(slot)] ?? []}
            photoTime={editor.picture.photoTime}
            active={editor.activeSlot === slot}
            onActivate={() => dispatch(setActiveSlot(slot))}
            onAdd={() => {
              dispatch(setActiveSlot(slot));
              setAddSlot(slot);
            }}
            onRemove={clipId => dispatch(removeClip({slot, clipId}))}
            onMove={(clipId, direction) =>
              dispatch(moveClip({slot, clipId, direction}))
            }
            onClear={() => dispatch(clearSlot(slot))}
          />
        ))}

        <Text style={styles.sectionLabel}>Graphics</Text>
        <HeadlineSection
          headlines={editor.headlines}
          seconds={editor.headlineSeconds}
          onAdd={(position, id) => dispatch(addHeadline({position, id}))}
          onChange={(position, id, text) =>
            dispatch(updateHeadline({position, id, text}))
          }
          onRemove={(position, id) => dispatch(removeHeadline({position, id}))}
          onSecondsChange={sec => dispatch(setHeadlineSeconds(sec))}
        />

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

        <Text style={styles.autosave}>Autosaved · New clears this project</Text>

        {busy ? <Text style={styles.busy}>Adding media…</Text> : null}
        <View style={{height: 24}} />
      </ScrollView>

      <View style={styles.actionBar}>
        {/* Preview button commented out
        <Pressable
          style={[styles.actionBtn, styles.previewBtn]}
          onPress={openExport}>
          <Text style={styles.previewBtnText}>▶  Preview</Text>
        </Pressable>
        */}
        <Pressable
          style={[styles.actionBtn, styles.exportBtn]}
          onPress={openExport}>
          <Text style={styles.exportBtnText}>
            {exporting ? 'Exporting…' : 'Export video'}
          </Text>
        </Pressable>
      </View>

      <FramePickerSheet
        visible={framePickerOpen}
        selected={editor.frameId}
        onSelect={id => dispatch(setFrame(id))}
        onClose={() => setFramePickerOpen(false)}
      />

      <AddMediaSheet
        visible={addSlot !== null}
        onClose={() => setAddSlot(null)}
        onGallery={() =>
          addSlot !== null && runPicker(addSlot, pickClipsFromGallery)
        }
        onCamera={() =>
          addSlot !== null && runPicker(addSlot, recordClipWithCamera)
        }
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
  playerWrap: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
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
    marginBottom: Spacing.sm,
    opacity: 0.8,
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
});
