import React, {useMemo, useRef, useState} from 'react';
import {
  LayoutChangeEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {Colors} from '../../constants/theme';
import {formatDuration} from '../../utils/format';

const GOLD = Colors.accentGold;

interface TimelineBarProps {
  playing: boolean;
  time: number;
  duration: number;
  onTogglePlay: () => void;
  /** called while dragging / on tap with the new time in seconds */
  onSeek: (seconds: number) => void;
}

export function TimelineBar({
  playing,
  time,
  duration,
  onTogglePlay,
  onSeek,
}: TimelineBarProps) {
  const [trackWidth, setTrackWidth] = useState(1);
  const widthRef = useRef(1);
  const durationRef = useRef(duration);
  durationRef.current = duration;
  const seekRef = useRef(onSeek);
  seekRef.current = onSeek;

  const pan = useMemo(() => {
    const toTime = (x: number) => {
      const ratio = Math.min(1, Math.max(0, x / widthRef.current));
      return ratio * durationRef.current;
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: e => seekRef.current(toTime(e.nativeEvent.locationX)),
      onPanResponderMove: e => seekRef.current(toTime(e.nativeEvent.locationX)),
    });
  }, []);

  const onLayout = (e: LayoutChangeEvent) => {
    widthRef.current = Math.max(1, e.nativeEvent.layout.width);
    setTrackWidth(widthRef.current);
  };

  const ratio = duration > 0 ? Math.min(1, time / duration) : 0;

  return (
    <View style={styles.row}>
      <Pressable onPress={onTogglePlay} style={styles.playBtn} hitSlop={6}>
        <Text style={styles.playIcon}>{playing ? '❚❚' : '▶'}</Text>
      </Pressable>
      <View style={styles.trackHit} onLayout={onLayout} {...pan.panHandlers}>
        <View style={styles.track} pointerEvents="none">
          <View style={[styles.fill, {width: ratio * trackWidth}]} />
        </View>
        <View
          pointerEvents="none"
          style={[styles.thumb, {left: ratio * trackWidth - 9}]}
        />
      </View>
      <Text style={styles.time}>
        {formatDuration(time)} / {formatDuration(duration)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 4,
  },
  playBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: {
    color: Colors.textPrimary,
    fontSize: 16,
  },
  trackHit: {
    flex: 1,
    height: 36,
    justifyContent: 'center',
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: GOLD,
  },
  thumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: GOLD,
  },
  time: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
});
