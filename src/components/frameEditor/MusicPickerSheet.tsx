import React from 'react';
import {Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {BUILTIN_MUSIC} from '../../services/audio/studioAudio';
import {Colors, Spacing} from '../../constants/theme';

interface MusicPickerSheetProps {
  visible: boolean;
  selectedUri: string | null;
  trackUris: Record<string, string>;
  onSelectBuiltin: (id: string, name: string, uri: string) => void;
  onImport: () => void;
  onClose: () => void;
}

export function MusicPickerSheet({
  visible,
  selectedUri,
  trackUris,
  onSelectBuiltin,
  onImport,
  onClose,
}: MusicPickerSheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, {paddingBottom: insets.bottom + 16}]}>
        <Text style={styles.title}>News music</Text>
        <Text style={styles.sub}>
          Free news beds made for this studio. You can also import an audio file.
        </Text>
        {BUILTIN_MUSIC.map(track => {
          const uri = trackUris[track.id];
          const active = !!uri && uri === selectedUri;
          return (
            <Pressable
              key={track.id}
              disabled={!uri}
              onPress={() => uri && onSelectBuiltin(track.id, track.name, uri)}
              style={[styles.row, active && styles.rowOn, !uri && styles.rowOff]}>
              <Text style={styles.rowTitle}>{track.name}</Text>
              <Text style={styles.rowMeta}>
                {uri ? (active ? 'Selected' : 'Use') : 'Preparing…'}
              </Text>
            </Pressable>
          );
        })}
        <Pressable onPress={onImport} style={styles.importBtn}>
          <Text style={styles.importText}>Import audio file</Text>
        </Pressable>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    backgroundColor: '#12151C',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  sub: {
    color: Colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 8,
  },
  rowOn: {
    backgroundColor: 'rgba(225,29,46,0.16)',
  },
  rowOff: {
    opacity: 0.5,
  },
  rowTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  rowMeta: {
    color: Colors.accentSoft,
    fontSize: 13,
    fontWeight: '700',
  },
  importBtn: {
    marginTop: 8,
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  importText: {
    color: Colors.white,
    fontWeight: '800',
    fontSize: 14,
  },
  closeBtn: {
    marginTop: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  closeText: {
    color: Colors.textMuted,
    fontWeight: '700',
  },
});
