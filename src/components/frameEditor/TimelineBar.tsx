import React, {useEffect, useMemo, useRef, useState} from 'react';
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
  /** called once when the user lifts their finger after a scrub */
  onSeekEnd?: (seconds: number) => void;
}

export function TimelineBar({
  playing,
  time,
  duration,
  onTogglePlay,
  onSeek,
  onSeekEnd,
}: TimelineBarProps) {
  const [trackWidth, setTrackWidth] = useState(1);
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubTime, setScrubTime] = useState(0);

  const widthRef = useRef(1);
  const trackPageXRef = useRef(0);
  const trackRef = useRef<View>(null);
  const durationRef = useRef(duration);
  durationRef.current = duration;
  const seekRef = useRef(onSeek);
  seekRef.current = onSeek;
  const seekEndRef = useRef(onSeekEnd);
  seekEndRef.current = onSeekEnd;
  const lastSeekRef = useRef(0);

  const measureTrack = () => {
    trackRef.current?.measureInWindow((x) => {
      trackPageXRef.current = x;
    });
  };

  const pan = useMemo(() => {
    const toTime = (pageX: number) => {
      const x = pageX - trackPageXRef.current;
      const ratio = Math.min(1, Math.max(0, x / widthRef.current));
      return ratio * durationRef.current;
    };
    /** Keep the thumb on the finger every move; only notify parent ~30fps. */
    let lastParentNotify = 0;
    const notifyParent = (seconds: number, force = false) => {
      const now = Date.now();
      if (!force && now - lastParentNotify < 32) {
        return;
      }
      lastParentNotify = now;
      seekRef.current(seconds);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: e => {
        measureTrack();
        const seconds = toTime(e.nativeEvent.pageX);
        lastSeekRef.current = seconds;
        setScrubbing(true);
        setScrubTime(seconds);
        notifyParent(seconds, true);
      },
      onPanResponderMove: e => {
        const seconds = toTime(e.nativeEvent.pageX);
        lastSeekRef.current = seconds;
        setScrubTime(seconds);
        notifyParent(seconds);
      },
      onPanResponderRelease: e => {
        const seconds = toTime(e.nativeEvent.pageX);
        lastSeekRef.current = seconds;
        setScrubTime(seconds);
        seekEndRef.current?.(seconds);
        setScrubbing(false);
      },
      onPanResponderTerminate: () => {
        seekEndRef.current?.(lastSeekRef.current);
        setScrubbing(false);
      },
    });
  }, []);

  // Keep local scrub time in sync when not dragging (playback / external seek).
  useEffect(() => {
    if (!scrubbing) {
      setScrubTime(time);
    }
  }, [time, scrubbing]);

  const onLayout = (e: LayoutChangeEvent) => {
    widthRef.current = Math.max(1, e.nativeEvent.layout.width);
    setTrackWidth(widthRef.current);
    measureTrack();
  };

  const displayTime = scrubbing ? scrubTime : time;
  const ratio = duration > 0 ? Math.min(1, displayTime / duration) : 0;
  const thumbLeft = Math.min(
    Math.max(0, ratio * trackWidth - 9),
    Math.max(0, trackWidth - 18),
  );

  return (
    <View style={styles.row}>
      <Pressable onPress={onTogglePlay} style={styles.playBtn} hitSlop={6}>
        <Text style={styles.playIcon}>{playing ? '❚❚' : '▶'}</Text>
      </Pressable>
      <View
        ref={trackRef}
        style={styles.trackHit}
        onLayout={onLayout}
        {...pan.panHandlers}>
        <View style={styles.track} pointerEvents="none">
          <View style={[styles.fill, {width: ratio * trackWidth}]} />
        </View>
        <View pointerEvents="none" style={[styles.thumb, {left: thumbLeft}]} />
      </View>
      <Text style={styles.time}>
        {formatDuration(displayTime)} / {formatDuration(duration)}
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
