import React, {useRef, useState} from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {FramePlayer} from '../../components/frameEditor/FramePlayer';
import {
  HeadlineImageRenderer,
  type HeadlineImageRendererHandle,
} from '../../components/frameEditor/HeadlineImageRenderer';
import {getFrame} from '../../frames/frames';
import {slotDuration} from '../../frames/timeline';
import {useAppSelector} from '../../hooks/redux';
import {
  DEFAULT_QUALITY,
  QUALITY_OPTIONS,
  getExportDims,
} from '../../services/rendering/frameExportPlan';
import {
  ExportCancelledError,
  cancelFrameExport,
  exportFrameVideo,
} from '../../services/rendering/frameExportService';
import {setPreviewProcessingPaused} from '../../services/video/previewProxy';
import type {FrameExportQuality} from '../../types';
import {formatDuration} from '../../utils/format';
import {Colors, Radii, Spacing} from '../../constants/theme';

const GOLD = Colors.accentGold;

export function FrameExportScreen() {
  const insets = useSafeAreaInsets();
  const {width: winW, height: winH} = useWindowDimensions();
  const editor = useAppSelector(s => s.frameEditor);
  const frame = getFrame(editor.frameId);

  const renderer = useRef<HeadlineImageRendererHandle>(null);
  const [quality, setQuality] = useState<FrameExportQuality>(DEFAULT_QUALITY);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [savedAs, setSavedAs] = useState<string | null>(null);

  const slotLists = frame.slots.map((_, i) => editor.clipsBySlot[String(i)] ?? []);
  const duration = Math.max(
    0,
    ...slotLists.map(l => slotDuration(l, editor.picture.photoTime)),
  );

  const previewMaxWidth = winW - Spacing.lg * 2;
  const previewMaxHeight = Math.max(
    180,
    Math.min(winH * (editor.aspect === '9:16' ? 0.42 : 0.3), 400),
  );

  const onExport = async () => {
    if (exporting) {
      return;
    }
    setExporting(true);
    setSavedAs(null);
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
      setSavedAs(`${result.width}×${result.height} · ${result.quality}`);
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

  const onCancel = () => {
    cancelFrameExport().catch(() => undefined);
  };

  const percent = Math.round(progress * 100);

  return (
    <View style={[styles.root, {paddingBottom: insets.bottom}]}>
      {/* Capture helper sits at the window top. The opaque content layer
          covers it, including any status-bar inset. */}
      <HeadlineImageRenderer ref={renderer} />

      <View style={styles.content}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>Preview</Text>
          {exporting ? (
            <View
              style={{
                height: previewMaxHeight,
                borderRadius: 10,
                backgroundColor: '#000',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text style={styles.meta}>Preview paused while exporting</Text>
            </View>
          ) : (
            <FramePlayer
              key={`${editor.frameId}_${editor.aspect}`}
              frame={frame}
              aspect={editor.aspect}
              clipsBySlot={editor.clipsBySlot}
              activeSlot={-1}
              transition={editor.transition}
              picture={editor.picture}
              headlines={editor.headlines}
              headlineSeconds={editor.headlineSeconds}
              previewToken={0}
              maxWidth={previewMaxWidth}
              maxHeight={previewMaxHeight}
              onSlotPress={() => undefined}
              autoPlay
            />
          )}
          <Text style={styles.meta}>
            {frame.name} · {editor.aspect} · {formatDuration(duration)}
          </Text>

          <Text style={styles.sectionTitle}>Quality</Text>
          <View style={styles.qualityRow}>
            {QUALITY_OPTIONS.map(q => {
              const active = q.id === quality;
              const dims = getExportDims(editor.aspect, q.id, frame.aspectRatio);
              return (
                <Pressable
                  key={q.id}
                  disabled={exporting}
                  onPress={() => setQuality(q.id)}
                  style={[
                    styles.qualityCard,
                    active && styles.qualityCardActive,
                    exporting && styles.dim,
                  ]}>
                  <Text
                    style={[styles.qualityLabel, active && styles.textActive]}>
                    {q.label}
                  </Text>
                  <Text style={[styles.qualityHint, active && styles.textActive]}>
                    {q.hint}
                  </Text>
                  <Text style={[styles.qualitySize, active && styles.textActive]}>
                    {dims.width}×{dims.height}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {exporting ? (
            <View style={styles.progressCard}>
              <Text style={styles.progressText}>
                {stage} {percent}%
              </Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, {width: `${percent}%`}]} />
              </View>
              <Text style={styles.progressHint}>
                Please keep the app open until the export finishes.
              </Text>
            </View>
          ) : null}

          {savedAs && !exporting ? (
            <Text style={styles.saved}>Saved to gallery ({savedAs})</Text>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          {exporting ? (
            <Pressable style={styles.cancelBtn} onPress={onCancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          ) : null}
          <Pressable
            disabled={exporting || duration <= 0}
            onPress={onExport}
            style={[
              styles.exportBtn,
              (exporting || duration <= 0) && styles.dim,
            ]}>
            <Text style={styles.exportText}>
              {exporting ? `Exporting… ${percent}%` : `Export ${quality}`}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    backgroundColor: Colors.background,
    zIndex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  sectionTitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: Spacing.sm,
    marginTop: Spacing.sm,
  },
  meta: {
    color: Colors.textMuted,
    fontSize: 13,
    marginTop: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  qualityRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  qualityCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  qualityCardActive: {
    backgroundColor: GOLD,
    borderColor: GOLD,
  },
  qualityLabel: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  qualityHint: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  qualitySize: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 4,
  },
  textActive: {
    color: '#1A1300',
  },
  progressCard: {
    marginTop: Spacing.lg,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  progressText: {
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  progressHint: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: Spacing.sm,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  barFill: {
    height: 8,
    backgroundColor: GOLD,
  },
  saved: {
    color: Colors.success,
    marginTop: Spacing.lg,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.backgroundElevated,
  },
  exportBtn: {
    flex: 1,
    height: 50,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GOLD,
  },
  exportText: {
    color: '#1A1300',
    fontSize: 16,
    fontWeight: '800',
  },
  cancelBtn: {
    height: 50,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cancelText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  dim: {
    opacity: 0.6,
  },
});
