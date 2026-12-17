import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {
  DEFAULT_QUALITY,
  QUALITY_OPTIONS,
  getExportDims,
} from '../../services/rendering/frameExportPlan';
import type {FrameAspect, FrameExportQuality} from '../../types';
import {Colors, Radii, Spacing} from '../../constants/theme';

interface ExportQualitySheetProps {
  visible: boolean;
  aspect: FrameAspect;
  frameAspectRatio: number;
  exporting: boolean;
  progress: number;
  stage: string;
  onExport: (quality: FrameExportQuality) => void;
  onCancelExport: () => void;
  onClose: () => void;
}

export function ExportQualitySheet({
  visible,
  aspect,
  frameAspectRatio,
  exporting,
  progress,
  stage,
  onExport,
  onCancelExport,
  onClose,
}: ExportQualitySheetProps) {
  const [quality, setQuality] = useState<FrameExportQuality>(DEFAULT_QUALITY);
  const percent = Math.round(progress * 100);

  useEffect(() => {
    if (visible) {
      setQuality(DEFAULT_QUALITY);
    }
  }, [visible]);

  if (!visible) {
    return null;
  }

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          if (!exporting) {
            onClose();
          }
        }}
      />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.title}>Export video</Text>
        <Text style={styles.subtitle}>Choose a quality, then tap Export.</Text>

        <View style={styles.qualityRow}>
          {QUALITY_OPTIONS.map(q => {
            const active = q.id === quality;
            const dims = getExportDims(aspect, q.id, frameAspectRatio);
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
                <Text style={[styles.qualityLabel, active && styles.textActive]}>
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
            <Pressable style={styles.cancelExport} onPress={onCancelExport}>
              <Text style={styles.cancelExportText}>Cancel export</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Pressable
              style={styles.exportBtn}
              onPress={() => onExport(quality)}>
              <Text style={styles.exportBtnText}>Export {quality}</Text>
            </Pressable>
            <Pressable style={styles.close} onPress={onClose}>
              <Text style={styles.closeText}>Cancel</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    zIndex: 40,
    elevation: 24,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: '#12151C',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginBottom: Spacing.sm,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  subtitle: {
    color: Colors.textMuted,
    fontSize: 12,
    marginBottom: Spacing.xs,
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
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  qualityCardActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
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
    color: Colors.white,
  },
  exportBtn: {
    marginTop: Spacing.sm,
    height: 50,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
  },
  exportBtnText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  progressCard: {
    marginTop: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.04)',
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
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  barFill: {
    height: 8,
    backgroundColor: Colors.accent,
  },
  cancelExport: {
    marginTop: Spacing.md,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  cancelExportText: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  close: {
    marginTop: 4,
    paddingVertical: 14,
    alignItems: 'center',
  },
  closeText: {
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  dim: {
    opacity: 0.6,
  },
});
