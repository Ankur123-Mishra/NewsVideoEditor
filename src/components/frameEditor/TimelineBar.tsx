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
    trackRef.current?.measureInWindow(x => {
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
    Math.max(0, ratio * trackWidth - 7),
    Math.max(0, trackWidth - 14),
  );

  return (
    <View style={styles.row}>
      <Pressable
        onPress={onTogglePlay}
        style={[styles.playBtn, playing && styles.playBtnActive]}
        hitSlop={8}>
        <Text style={[styles.playIcon, !playing && styles.playIconOffset]}>
          {playing ? '❚❚' : '▶'}
        </Text>
      </Pressable>
      <View
        ref={trackRef}
        style={styles.trackHit}
        onLayout={onLayout}
        {...pan.panHandlers}>
        <View style={styles.track} pointerEvents="none">
          <View style={[styles.fill, {width: Math.max(2, ratio * trackWidth)}]} />
        </View>
        <View
          pointerEvents="none"
          style={[
            styles.thumb,
            scrubbing && styles.thumbActive,
            {left: thumbLeft},
          ]}
        />
      </View>
      <View style={styles.timeBlock}>
        <Text style={styles.timeNow}>{formatDuration(displayTime)}</Text>
        <Text style={styles.timeTotal}>{formatDuration(duration)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  playBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#E11D2E',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  playBtnActive: {
    backgroundColor: '#B81522',
  },
  playIcon: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  playIconOffset: {
    marginLeft: 2,
  },
  trackHit: {
    flex: 1,
    height: 36,
    justifyContent: 'center',
  },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: Colors.accentSoft,
    borderRadius: 2,
  },
  thumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.white,
    top: 11,
    borderWidth: 2,
    borderColor: Colors.accentSoft,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 3,
  },
  thumbActive: {
    transform: [{scale: 1.2}],
  },
  timeBlock: {
    minWidth: 44,
    alignItems: 'flex-end',
  },
  timeNow: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  timeTotal: {
    color: Colors.textMuted,
    fontSize: 10,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
});
