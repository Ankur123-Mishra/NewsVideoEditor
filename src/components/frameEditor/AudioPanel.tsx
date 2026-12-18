import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {StudioAudioSettings} from '../../types';
import {Colors, Spacing} from '../../constants/theme';
import {formatDuration} from '../../utils/format';
import {VolumeStepper} from './VolumeStepper';

interface AudioPanelProps {
  audio: StudioAudioSettings;
  recording: boolean;
  recordSeconds: number;
  recordBusy: boolean;
  onChange: (patch: Partial<StudioAudioSettings>) => void;
  onRecord: () => void;
  onPickFile: () => void;
  onRemoveAttached: () => void;
  onAddMusic: () => void;
  onPickNewsMusic: () => void;
  onRemoveMusic: () => void;
}

export function AudioPanel({
  audio,
  recording,
  recordSeconds,
  recordBusy,
  onChange,
  onRecord,
  onPickFile,
  onRemoveAttached,
  onAddMusic,
  onPickNewsMusic,
  onRemoveMusic,
}: AudioPanelProps) {
  const hasMusic = !!audio.musicUri;
  const hasAttached = !!audio.attachedUri;
  const attachedLabel =
    audio.attachedSource === 'record'
      ? audio.attachedName || 'Voice recording'
      : audio.attachedName || 'Audio file';

  return (
    <View>
      <View style={styles.actionRow}>
        <Pressable
          onPress={onRecord}
          disabled={recordBusy}
          style={[
            styles.actionBtn,
            recording && styles.actionBtnLive,
            recordBusy && styles.actionBtnBusy,
          ]}>
          <View style={[styles.recDot, recording && styles.recDotLive]} />
          <Text style={[styles.actionText, recording && styles.actionTextLive]}>
            {recording ? 'Stop' : 'Record'}
          </Text>
        </Pressable>
        <Pressable
          onPress={onPickFile}
          disabled={recording || recordBusy}
          style={[
            styles.actionBtn,
            (recording || recordBusy) && styles.actionBtnBusy,
          ]}>
          <Text style={styles.fileIcon}>▤</Text>
          <Text style={styles.actionText}>File</Text>
        </Pressable>
      </View>

      {recording ? (
        <View style={styles.recordingCard}>
          <View style={styles.recPulse} />
          <View style={styles.musicCopy}>
            <Text style={styles.musicTitle}>Recording voice…</Text>
            <Text style={styles.musicSub}>
              {formatDuration(recordSeconds)} · tap Stop to attach it to the
              video
            </Text>
          </View>
        </View>
      ) : hasAttached ? (
        <View style={styles.musicCard}>
          <View style={styles.musicIcon}>
            <Text style={styles.musicNote}>
              {audio.attachedSource === 'record' ? '●' : '♪'}
            </Text>
          </View>
          <View style={styles.musicCopy}>
            <Text style={styles.musicTitle} numberOfLines={1}>
              {attachedLabel}
            </Text>
            <Text style={styles.musicSub}>Attached to this video</Text>
          </View>
          <Pressable onPress={onRemoveAttached} style={styles.removeBtn}>
            <Text style={styles.removeText}>Remove</Text>
          </Pressable>
        </View>
      ) : (
        <Text style={styles.attachHint}>
          Record your voice, or pick an audio file, to attach it to the video.
        </Text>
      )}

      {hasAttached && !recording ? (
        <View style={styles.volRow}>
          <Text style={styles.volLabel}>Attached audio volume</Text>
          <VolumeStepper
            value={audio.attachedVolume}
            onChange={attachedVolume => onChange({attachedVolume})}
          />
        </View>
      ) : null}

      <Text style={styles.section}>Background music</Text>
      <View style={styles.musicCard}>
        <View style={styles.musicIcon}>
          <Text style={styles.musicNote}>♪</Text>
        </View>
        <View style={styles.musicCopy}>
          <Text style={styles.musicTitle} numberOfLines={1}>
            {hasMusic ? audio.musicName || 'Music' : 'Music'}
          </Text>
          <Text style={styles.musicSub}>
            {hasMusic ? 'Plays in full video' : 'Add a track for the full video'}
          </Text>
        </View>
        {hasMusic ? (
          <Pressable onPress={onRemoveMusic} style={styles.removeBtn}>
            <Text style={styles.removeText}>Remove</Text>
          </Pressable>
        ) : (
          <Pressable onPress={onAddMusic} style={styles.addBtn}>
            <Text style={styles.addText}>Add</Text>
          </Pressable>
        )}
      </View>

      <Pressable onPress={onPickNewsMusic} style={styles.newsMusic}>
        <Text style={styles.newsMusicText}>
          ♪  न्यूज़ म्यूजिक चुनें / News music
        </Text>
      </Pressable>

      <View style={styles.volRow}>
        <Text style={styles.volLabel}>Music volume</Text>
        <VolumeStepper
          value={audio.musicVolume}
          onChange={musicVolume => onChange({musicVolume})}
        />
      </View>

      <Pressable
        onPress={() => onChange({gfxEnabled: !audio.gfxEnabled})}
        style={styles.checkRow}>
        <Text style={styles.checkLabel}>GFX and Breaking sound</Text>
        <View style={[styles.check, audio.gfxEnabled && styles.checkOn]}>
          {audio.gfxEnabled ? <Text style={styles.checkMark}>✓</Text> : null}
        </View>
      </Pressable>

      <Text style={styles.help}>
        The whoosh and boom sounds of GFX and of the Breaking Flash templates.
        All are made for Khabar Studio, free to use on your channel.
      </Text>

      <View style={styles.volRow}>
        <Text style={[styles.volLabel, styles.volLabelWrap]}>
          GFX and Breaking volume
        </Text>
        <VolumeStepper
          value={audio.gfxVolume}
          onChange={gfxVolume => onChange({gfxVolume})}
        />
      </View>

      <Text style={styles.blockTitle}>Video sound (all together)</Text>
      <Text style={styles.help}>
        Turn the sound of all clips up or down at once. Each clip also has its
        own sound button.
      </Text>

      <View style={styles.volRow}>
        <Text style={styles.volLabel}>All clips volume</Text>
        <VolumeStepper
          value={audio.clipsVolume}
          onChange={clipsVolume => onChange({clipsVolume})}
        />
      </View>
      <View style={styles.volRow}>
        <Text style={styles.volLabel}>All bytes volume</Text>
        <VolumeStepper
          value={audio.bytesVolume}
          onChange={bytesVolume => onChange({bytesVolume})}
        />
      </View>
      <View style={styles.volRow}>
        <Text style={styles.volLabel}>All anchors volume</Text>
        <VolumeStepper
          value={audio.anchorsVolume}
          onChange={anchorsVolume => onChange({anchorsVolume})}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#12151C',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 14,
  },
  actionBtnLive: {
    backgroundColor: 'rgba(225,29,46,0.18)',
    borderColor: 'rgba(225,29,46,0.45)',
  },
  actionBtnBusy: {
    opacity: 0.55,
  },
  recDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.accent,
  },
  recDotLive: {
    backgroundColor: Colors.accentSoft,
  },
  fileIcon: {
    color: Colors.accent,
    fontSize: 16,
    fontWeight: '700',
  },
  actionText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  actionTextLive: {
    color: Colors.accentSoft,
  },
  attachHint: {
    color: Colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: Spacing.md,
  },
  recordingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(225,29,46,0.12)',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(225,29,46,0.35)',
    padding: 14,
    marginBottom: Spacing.md,
  },
  recPulse: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.accent,
  },
  section: {
    color: Colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    marginTop: 4,
  },
  musicCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#12151C',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 14,
    marginBottom: Spacing.sm,
  },
  musicIcon: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  musicNote: {
    color: Colors.accent,
    fontSize: 20,
  },
  musicCopy: {
    flex: 1,
  },
  musicTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  musicSub: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  addBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  addText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  removeBtn: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  removeText: {
    color: Colors.accentSoft,
    fontSize: 13,
    fontWeight: '700',
  },
  newsMusic: {
    backgroundColor: '#12151C',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: Spacing.md,
  },
  newsMusicText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  volRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    gap: 12,
  },
  volLabel: {
    flex: 1,
    color: Colors.textMuted,
    fontSize: 15,
    fontWeight: '500',
  },
  volLabelWrap: {
    maxWidth: '42%',
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#12151C',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: Spacing.md,
  },
  checkLabel: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  checkMark: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  help: {
    color: Colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: Spacing.md,
  },
  blockTitle: {
    color: Colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
    marginTop: 6,
    marginBottom: 8,
  },
});
