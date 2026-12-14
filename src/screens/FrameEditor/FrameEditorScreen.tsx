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
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {FramePlayer} from '../../components/frameEditor/FramePlayer';
import {FramePickerSheet} from '../../components/frameEditor/FramePickerSheet';
import {AddMediaSheet} from '../../components/frameEditor/AddMediaSheet';
import {SlotClipsCard} from '../../components/frameEditor/SlotClipsCard';
import {HeadlineSection} from '../../components/frameEditor/HeadlineSection';
import {CollapsibleCard} from '../../components/frameEditor/CollapsibleCard';
import {TransitionSection} from '../../components/frameEditor/TransitionSection';
import {PictureSection} from '../../components/frameEditor/PictureSection';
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
import type {
  FrameAspect,
  FrameClip,
  RootStackParamList,
  TransitionId,
} from '../../types';
import {Colors, Radii, Spacing} from '../../constants/theme';

const GOLD = Colors.accentGold;
const ASPECTS: {id: FrameAspect; label: string}[] = [
  {id: '16:9', label: '16:9'},
  {id: '9:16', label: '9:16'},
];

export function FrameEditorScreen() {
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList, 'FrameEditor'>>();
  const {width: winW, height: winH} = useWindowDimensions();

  const editor = useAppSelector(s => s.frameEditor);
  const frame = getFrame(editor.frameId);

  const [hydrated, setHydrated] = useState(false);
  const [framePickerOpen, setFramePickerOpen] = useState(false);
  const [addSlot, setAddSlot] = useState<number | null>(null);
  const [previewToken, setPreviewToken] = useState(0);
  const [busy, setBusy] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      setAddSlot(null);
      await new Promise<void>(resolve =>
        setTimeout(resolve, Platform.OS === 'ios' ? 400 : 50),
      );
      try {
        setBusy(true);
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

  /** Opens the preview + quality + export screen. */
  const openExport = () => {
    if (!hasClips) {
      Alert.alert(
        'Add a video first',
        'Add at least one video or photo to a frame slot before previewing or exporting.',
      );
      return;
    }
    navigation.navigate('FrameExport');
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
      style={[
        styles.root,
        {paddingTop: insets.top, paddingBottom: insets.bottom},
      ]}>
      {/* Top bar: back / title / new */}
      <View style={styles.topBar}>
        <Pressable onPress={openExport} hitSlop={10} style={styles.topSpacer}>
          <Text style={styles.exportText}>Export</Text>
        </Pressable>
        <Text style={styles.screenTitle}>Video Editor</Text>
        <Pressable onPress={onNewVideo} hitSlop={10}>
          <Text style={styles.newText}>New video</Text>
        </Pressable>
      </View>

      {/* Frame change + 16:9 / 9:16 */}
      <View style={styles.toolsRow}>
        <Pressable
          style={styles.frameBtn}
          onPress={() => setFramePickerOpen(true)}>
          <Text style={styles.frameBtnLabel}>Frame</Text>
          <Text style={styles.frameBtnValue} numberOfLines={1}>
            {frame.name}
          </Text>
          <Text style={styles.frameBtnChevron}>⌄</Text>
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

      {/* Preview + player */}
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
        />
      </View>

      {/* Controls */}
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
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

        <Text style={styles.autosave}>
          Your work saves by itself. Tap New video at the top to start another
          one.
        </Text>

        <View style={styles.moreRow}>
          <Text style={styles.moreText}>MORE OPTIONS</Text>
          <View style={styles.moreLine} />
        </View>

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

        {busy ? <Text style={styles.busy}>Adding media…</Text> : null}
        <View style={{height: 32}} />
      </ScrollView>

      {/* Preview / Export */}
      <View style={styles.actionBar}>
        <Pressable
          style={[styles.actionBtn, styles.previewBtn]}
          onPress={openExport}>
          <Text style={styles.previewBtnText}>▶  Preview</Text>
        </Pressable>
        <Pressable
          style={[styles.actionBtn, styles.exportBtn]}
          onPress={openExport}>
          <Text style={styles.exportBtnText}>Export</Text>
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  topSpacer: {
    minWidth: 70,
  },
  screenTitle: {
    color: Colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  exportText: {
    color: GOLD,
    fontSize: 15,
    fontWeight: '700',
  },
  newText: {
    color: GOLD,
    fontSize: 15,
    fontWeight: '700',
    minWidth: 70,
    textAlign: 'right',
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
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    height: 44,
  },
  frameBtnLabel: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  frameBtnValue: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  frameBtnChevron: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  aspectGroup: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    padding: 3,
    gap: 3,
  },
  aspectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: Radii.sm,
  },
  aspectBtnActive: {
    backgroundColor: GOLD,
  },
  aspectIcon: {
    borderWidth: 1.5,
    borderColor: Colors.textSecondary,
    borderRadius: 2,
  },
  iconWide: {width: 16, height: 10},
  iconTall: {width: 10, height: 16},
  aspectIconActive: {
    borderColor: '#1A1300',
  },
  aspectText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  aspectTextActive: {
    color: '#1A1300',
  },
  playerWrap: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  autosave: {
    color: Colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    marginVertical: Spacing.lg,
  },
  moreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: Spacing.md,
  },
  moreText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  moreLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  actionBar: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.backgroundElevated,
  },
  actionBtn: {
    flex: 1,
    height: 48,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBtn: {
    borderWidth: 1.5,
    borderColor: GOLD,
  },
  previewBtnText: {
    color: GOLD,
    fontSize: 16,
    fontWeight: '800',
  },
  exportBtn: {
    backgroundColor: GOLD,
  },
  exportBtnText: {
    color: '#1A1300',
    fontSize: 16,
    fontWeight: '800',
  },
  busy: {
    color: GOLD,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
});
