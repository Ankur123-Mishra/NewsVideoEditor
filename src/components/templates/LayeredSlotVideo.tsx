import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import Video, {type VideoRef} from 'react-native-video';
import {SAFE_VIDEO_PROPS} from '../common/videoPlayback';
import type {VideoAsset, VideoFitMode} from '../../types';

interface LayeredSlotVideoProps {
  media: VideoAsset;
  playing: boolean;
  muted: boolean;
  volume?: number;
  fitMode: VideoFitMode;
  /** Repeat only when this slot has a single clip, like video frames. */
  repeat?: boolean;
  /** Only seek when this bumps (scrub / loop reset) — never every frame */
  seekToken: number;
  seekTime: number;
  onDuration?: (duration: number) => void;
}

function LayeredSlotVideoImpl({
  media,
  playing,
  muted,
  volume = 1,
  fitMode,
  repeat = true,
  seekToken,
  seekTime,
  onDuration,
}: LayeredSlotVideoProps) {
  const videoRef = useRef<VideoRef>(null);
  const seekTimeRef = useRef(seekTime);
  seekTimeRef.current = seekTime;
  const onDurationRef = useRef(onDuration);
  onDurationRef.current = onDuration;

  // Seeking before ExoPlayer/AVPlayer is ready causes stutter / freezes.
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const pendingSeekRef = useRef<number | null>(null);

  useEffect(() => {
    setReady(false);
    readyRef.current = false;
    pendingSeekRef.current = null;
  }, [media.uri]);

  useEffect(() => {
    if (seekToken <= 0) {
      return;
    }
    const target = Math.max(0, seekTimeRef.current);
    if (!readyRef.current) {
      pendingSeekRef.current = target;
      return;
    }
    try {
      videoRef.current?.seek(target);
    } catch {
      // ignore OEM seek errors
    }
  }, [seekToken]);

  return (
    <View style={styles.root}>
      <Video
        ref={videoRef}
        source={{uri: media.uri}}
        style={styles.media}
        resizeMode={fitMode === 'fit' ? 'contain' : 'cover'}
        paused={!playing || !ready}
        muted={muted || volume <= 0}
        volume={Math.max(0, Math.min(1, volume))}
        repeat={repeat}
        controls={false}
        progressUpdateInterval={250}
        {...SAFE_VIDEO_PROPS}
        onError={() => {
          readyRef.current = false;
          setReady(false);
        }}
        onLoad={meta => {
          readyRef.current = true;
          setReady(true);
          const reported = meta?.duration ?? 0;
          if (reported > 0.2) {
            onDurationRef.current?.(reported);
          }
          const target = pendingSeekRef.current;
          pendingSeekRef.current = null;
          if (target != null && target > 0.05) {
            try {
              videoRef.current?.seek(target);
            } catch {
              // ignore
            }
          }
        }}
      />
    </View>
  );
}

/**
 * Do not re-render on every timeline tick — only when media / play state /
 * seekToken / fit / mute change. seekTime is read from a ref inside the seek effect.
 */
export const LayeredSlotVideo = React.memo(
  LayeredSlotVideoImpl,
  (prev, next) =>
    prev.media.uri === next.media.uri &&
    prev.playing === next.playing &&
    prev.muted === next.muted &&
    prev.volume === next.volume &&
    prev.fitMode === next.fitMode &&
    prev.repeat === next.repeat &&
    prev.seekToken === next.seekToken &&
    prev.onDuration === next.onDuration,
);

const styles = StyleSheet.create({
  root: {
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  media: {
    width: '100%',
    height: '100%',
  },
});
