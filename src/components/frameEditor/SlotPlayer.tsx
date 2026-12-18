import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, Image, StyleSheet, View} from 'react-native';
import Video, {type VideoRef} from 'react-native-video';
import {SAFE_VIDEO_PROPS} from '../common/videoPlayback';
import type {FrameClip, PictureSettings, TransitionId} from '../../types';

interface SlotPlayerProps {
  clip: FrameClip;
  width: number;
  height: number;
  playing: boolean;
  muted: boolean;
  volume?: number;
  /** seconds into the clip at the moment this component renders */
  localTime: number;
  /** bump to re-seek the video to `localTime` (timeline scrubbing) */
  seekToken: number;
  transition: TransitionId;
  /** bump to replay the transition on the current clip */
  previewToken: number;
  picture: PictureSettings;
  /** When camera clips report duration 0, fill it from the player once known. */
  onDuration?: (clipId: string, duration: number) => void;
  /** First decoded frame / photo is on screen. */
  onReady?: () => void;
}

const TRANSITION_MS = 450;

function playbackUri(clip: FrameClip): string {
  return clip.previewUri || clip.uri;
}

function SlotPlayerImpl({
  clip,
  width,
  height,
  playing,
  muted,
  volume = 1,
  localTime,
  seekToken,
  transition,
  previewToken,
  picture,
  onDuration,
  onReady,
}: SlotPlayerProps) {
  const videoRef = useRef<VideoRef>(null);
  const progress = useRef(new Animated.Value(1)).current;
  const localTimeRef = useRef(localTime);
  localTimeRef.current = localTime;
  const firstRun = useRef(true);
  // Seeking before ExoPlayer/AVPlayer is ready (common with heavy camera files)
  // can native-crash the app. Gate all seeks behind this flag.
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const pendingSeekRef = useRef<number | null>(null);
  const onDurationRef = useRef(onDuration);
  onDurationRef.current = onDuration;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const desiredUri = playbackUri(clip);
  // A finished preview proxy must not reload the decoder while this clip is
  // on screen. Swapping the source mid-play was blanking the slot.
  const [uri, setUri] = useState(desiredUri);
  const readyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!desiredUri || desiredUri === uri || playing) {
      return;
    }
    setUri(desiredUri);
  }, [desiredUri, playing, uri]);

  const markReady = () => {
    if (readyRef.current) {
      onReadyRef.current?.();
      return;
    }
    readyRef.current = true;
    setReady(true);
    onReadyRef.current?.();
  };

  useEffect(() => {
    setReady(false);
    readyRef.current = false;
    pendingSeekRef.current = null;
    if (readyTimer.current) {
      clearTimeout(readyTimer.current);
      readyTimer.current = null;
    }
  }, [clip.id, uri]);


  useEffect(() => {
    return () => {
      if (readyTimer.current) {
        clearTimeout(readyTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (clip.type === 'photo') {
      markReady();
    }
    // Photos are ready as soon as they mount; Image onLoad is a second path.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clip.id, clip.type, uri]);

  // Play the chosen transition whenever a new clip appears (or on demand).
  useEffect(() => {
    const isInitial = firstRun.current && previewToken === 0;
    firstRun.current = false;
    if (transition === 'cut' || isInitial) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: TRANSITION_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [clip.id, previewToken, transition, progress]);

  useEffect(() => {
    if (clip.type !== 'video' || seekToken <= 0) {
      return;
    }
    const target = localTimeRef.current;
    if (!readyRef.current) {
      pendingSeekRef.current = target;
      return;
    }
    try {
      videoRef.current?.seek(target);
    } catch {
      // Native seek can throw on some OEM builds; ignore.
    }
  }, [seekToken, clip.type]);

  let contentStyle: any = null;
  switch (transition) {
    case 'fade':
      contentStyle = {opacity: progress};
      break;
    case 'slide':
      contentStyle = {
        transform: [
          {
            translateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [width, 0],
            }),
          },
        ],
      };
      break;
    case 'push_up':
      contentStyle = {
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [height, 0],
            }),
          },
        ],
      };
      break;
    case 'zoom':
      contentStyle = {
        opacity: progress,
        transform: [
          {
            scale: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0.5, 1],
            }),
          },
        ],
      };
      break;
    default:
      break;
  }

  const flashOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });
  const dipOpacity = progress.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [1, 1, 0],
  });

  // Live-preview approximation of the "Picture" settings.
  const {brightness, contrast, color} = picture;
  const darkOpacity = brightness < 1 ? (1 - brightness) * 0.9 : 0;
  const lightOpacity = brightness > 1 ? (brightness - 1) * 0.7 : 0;
  const flatOpacity =
    (contrast < 1 ? (1 - contrast) * 0.7 : 0) +
    (color < 1 ? (1 - color) * 0.7 : 0);

  const poster = clip.previewPoster;

  return (
    <View style={[styles.root, {width, height}]} collapsable={false}>
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.clip, contentStyle]}>
        {clip.type === 'video' && uri ? (
          <Video
            ref={videoRef}
            source={{uri}}
            style={styles.media}
            resizeMode="cover"
            paused={!playing || !ready}
            muted={muted || volume <= 0 || !!clip.muted}
            volume={Math.max(0, Math.min(1, volume))}
            repeat
            controls={false}
            poster={poster}
            posterResizeMode="cover"
            {...SAFE_VIDEO_PROPS}
            onError={() => {
              // Keep the last frame / poster instead of tearing the player down.
              onReadyRef.current?.();
            }}
            onReadyForDisplay={() => {
              markReady();
            }}
            onLoad={meta => {
              const reported = meta?.duration ?? 0;
              if (reported > 0.2 && (!clip.duration || clip.duration <= 0)) {
                onDurationRef.current?.(clip.id, reported);
              }
              const target =
                pendingSeekRef.current ??
                (localTimeRef.current > 0.3 ? localTimeRef.current : null);
              pendingSeekRef.current = null;
              if (target != null && target > 0.05) {
                try {
                  videoRef.current?.seek(target);
                } catch {
                  // ignore
                }
              }
              // Prefer onReadyForDisplay so the slot swaps only after a real frame.
              // Some Android builds skip that event, so fall back shortly after load.
              if (!readyTimer.current) {
                readyTimer.current = setTimeout(() => {
                  readyTimer.current = null;
                  markReady();
                }, 280);
              }
            }}
          />
        ) : (
          <Image
            source={{uri: clip.uri}}
            style={styles.media}
            resizeMode="cover"
            onLoad={() => markReady()}
          />
        )}
      </Animated.View>

      {!ready && poster ? (
        <Image
          source={{uri: poster}}
          style={styles.poster}
          resizeMode="cover"
        />
      ) : null}

      {transition === 'flash' ? (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.white,
            {opacity: flashOpacity},
          ]}
        />
      ) : null}
      {transition === 'dip_black' ? (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.black,
            {opacity: dipOpacity},
          ]}
        />
      ) : null}

      {darkOpacity > 0 ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.black,
            {opacity: darkOpacity},
          ]}
        />
      ) : null}
      {lightOpacity > 0 ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.white,
            {opacity: lightOpacity},
          ]}
        />
      ) : null}
      {flatOpacity > 0 ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.gray,
            {opacity: Math.min(flatOpacity, 0.85)},
          ]}
        />
      ) : null}
    </View>
  );
}

/**
 * `localTime` only matters at mount and when `seekToken` changes, so it is left
 * out of the comparison: the clip is not re-rendered on every timeline tick.
 */
export const SlotPlayer = React.memo(
  SlotPlayerImpl,
  (prev, next) =>
    prev.clip === next.clip &&
    prev.width === next.width &&
    prev.height === next.height &&
    prev.playing === next.playing &&
    prev.muted === next.muted &&
    prev.volume === next.volume &&
    prev.seekToken === next.seekToken &&
    prev.transition === next.transition &&
    prev.previewToken === next.previewToken &&
    prev.picture === next.picture &&
    prev.onDuration === next.onDuration,
);

const styles = StyleSheet.create({
  root: {
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  // The clip never draws outside the slot: it is scaled down to fit inside it.
  clip: {overflow: 'hidden'},
  media: {width: '100%', height: '100%'},
  poster: {
    ...StyleSheet.absoluteFill,
  },
  black: {backgroundColor: '#000'},
  white: {backgroundColor: '#FFF'},
  gray: {backgroundColor: '#808080'},
});
