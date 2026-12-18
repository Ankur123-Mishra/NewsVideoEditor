import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {StudioTab} from '../../types';
import {Colors} from '../../constants/theme';

interface StudioTabBarProps {
  active: StudioTab;
  onChange: (tab: StudioTab) => void;
}

const TABS: {id: StudioTab; label: string}[] = [
  {id: 'video', label: 'Video'},
  {id: 'audio', label: 'Audio'},
  {id: 'news', label: 'News'},
];

function VideoIcon({active}: {active: boolean}) {
  const color = active ? Colors.accentSoft : Colors.textMuted;
  return (
    <View style={[styles.cam, {borderColor: color}]}>
      <View style={[styles.camLens, {borderColor: color}]} />
    </View>
  );
}

function AudioIcon({active}: {active: boolean}) {
  const color = active ? Colors.accentSoft : Colors.textMuted;
  return (
    <View style={styles.noteWrap}>
      <View style={[styles.noteHead, {backgroundColor: color}]} />
      <View style={[styles.noteStem, {backgroundColor: color}]} />
      <View style={[styles.noteFlag, {backgroundColor: color}]} />
    </View>
  );
}

function NewsIcon({active}: {active: boolean}) {
  return (
    <Text style={[styles.tIcon, active && styles.tIconActive]}>T</Text>
  );
}

export function StudioTabBar({active, onChange}: StudioTabBarProps) {
  return (
    <View style={styles.bar}>
      {TABS.map(tab => {
        const selected = tab.id === active;
        return (
          <Pressable
            key={tab.id}
            onPress={() => onChange(tab.id)}
            style={styles.tab}>
            <View style={[styles.iconPill, selected && styles.iconPillActive]}>
              {tab.id === 'video' ? (
                <VideoIcon active={selected} />
              ) : tab.id === 'audio' ? (
                <AudioIcon active={selected} />
              ) : (
                <NewsIcon active={selected} />
              )}
            </View>
            <Text style={[styles.label, selected && styles.labelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-around',
    paddingTop: 8,
    paddingBottom: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
    backgroundColor: '#0A0C12',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  iconPill: {
    minWidth: 46,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: 'rgba(225,29,46,0.2)',
  },
  label: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  labelActive: {
    color: Colors.accentSoft,
    fontWeight: '700',
  },
  cam: {
    width: 18,
    height: 13,
    borderWidth: 1.6,
    borderRadius: 3,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: 2,
  },
  camLens: {
    width: 6,
    height: 6,
    borderRadius: 3,
    borderWidth: 1.4,
  },
  noteWrap: {
    width: 16,
    height: 16,
  },
  noteHead: {
    position: 'absolute',
    left: 1,
    bottom: 1,
    width: 7,
    height: 5,
    borderRadius: 3,
    transform: [{rotate: '-18deg'}],
  },
  noteStem: {
    position: 'absolute',
    left: 7,
    top: 1,
    width: 2,
    height: 12,
    borderRadius: 1,
  },
  noteFlag: {
    position: 'absolute',
    left: 8,
    top: 1,
    width: 6,
    height: 3,
    borderRadius: 1,
  },
  tIcon: {
    color: Colors.textMuted,
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 20,
  },
  tIconActive: {
    color: Colors.accentSoft,
  },
});
