import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Animated,
  AppState,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useIsFocused} from '@react-navigation/native';
import Video, {type VideoRef} from 'react-native-video';
import {SAFE_VIDEO_PROPS} from '../common/videoPlayback';
import {SlotStage} from './SlotStage';
import {HeadlineBarText} from './HeadlineBarText';
import {ReporterCard} from './ReporterCard';
import {reporterVisibleAt, splitNewsLines} from './newsTiming';
import {TimelineBar} from './TimelineBar';
import {currentHeadline, locateClip, slotDuration} from '../../frames/timeline';
import type {FrameDefinition} from '../../frames/frames';
import {AnimatedSlot} from './AnimatedSlot';
import {
  FRAME_REST_TIME,
  getFrameLayoutAt,
  getSlotRestRects,
} from '../../frames/layouts';
import type {
  FrameAspect,
  FrameClip,
  FrameHeadlines,
  HeadlineMotion,
  HeadlinePosition,
  PictureSettings,
  StudioNewsExtras,
  StudioSection,
  TransitionId,
} from '../../types';
import {Colors} from '../../constants/theme';

/** Playhead / progress-bar update cadence (~30 fps). */
const TICK_MS = 33;
/** How often slot videos are re-sought while the user is dragging the bar. */
const SCRUB_SEEK_MS = 80;
/** Frame-video position update interval; slots glide between updates. */
const FRAME_PROGRESS_MS = 33;
const GLIDE_MS = FRAME_PROGRESS_MS;
const DEFAULT_FRAME_SECONDS = 15;

function BottomScroller({
  text,
  width,
  height,
  playing,
  speed,
}: {
  text: string;
  width: number;
  height: number;
  playing: boolean;
  speed: number;
}) {
  const x = useRef(new Animated.Value(width)).current;
  useEffect(() => {
    x.setValue(width);
    if (!playing || !text) {
      return;
    }
    const distance = width + Math.max(width, text.length * 10);
    const duration = Math.max(2500, (distance / Math.max(20, speed)) * 1000);
    const loop = Animated.loop(
      Animated.timing(x, {
        toValue: -distance,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [playing, speed, text, width, x]);

  return (
    <View style={[styles.scrollerClip, {width, height}]}>
      <Animated.Text
        numberOfLines={1}
        style={[
          styles.scrollerText,
          {fontSize: height * 0.42, transform: [{translateX: x}]},
        ]}>
        {text}
      </Animated.Text>
    </View>
  );
}

function MovingLocationBadge({
  text,
  playing,
  width,
}: {
  text: string;
  playing: boolean;
  width: number;
}) {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    x.setValue(0);
    if (!playing) {
      return;
    }
    const travel = Math.max(12, width * 0.18);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(x, {
          toValue: travel,
          duration: 2200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(x, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [playing, width, x]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.locationBadge, {transform: [{translateX: x}]}]}>
      <Text style={styles.locationText} numberOfLines={1}>
        {text}
      </Text>
    </Animated.View>
  );
}

function slotStillUri(clip: FrameClip | undefined): string | undefined {
  if (!clip) {
    return undefined;
  }
  if (clip.type === 'photo') {
    return clip.uri;
  }
  return clip.previewPoster;
}

interface FramePlayerProps {
  frame: FrameDefinition;
  aspect: FrameAspect;
  clipsBySlot: Record<string, FrameClip[]>;
  activeSlot: number;
  transition: TransitionId;
  picture: PictureSettings;
  headlines: FrameHeadlines;
  headlineSeconds: number;
  previewToken: number;
  maxWidth: number;
  maxHeight: number;
  onSlotPress: (slot: number) => void;
  /** When a clip's real duration is discovered (e.g. camera reported 0). */
  onClipDuration?: (clipId: string, duration: number) => void;
  /** start playing as soon as the player is shown */
  autoPlay?: boolean;
  /** Unmount every video decoder (gallery, export, background). */
  suspended?: boolean;
  /** Keep the current frame on screen, but do not play. */
  forcePaused?: boolean;
  selectedSection?: StudioSection;
  onHeadlinePress?: (position: HeadlinePosition) => void;
  clipVolume?: number;
  bytesVolume?: number;
  headlineMotion?: HeadlineMotion;
  news?: StudioNewsExtras;
  onNewsChange?: (patch: Partial<StudioNewsExtras>) => void;
  onPlayingChange?: (playing: boolean) => void;
  onAudioCue?: (cue: 'whoosh' | 'boom') => void;
}

export function FramePlayer({
  frame,
  aspect,
  clipsBySlot,
  activeSlot,
  transition,
  picture,
  headlines,
  headlineSeconds,
  previewToken,
  maxWidth,
  maxHeight,
  onSlotPress,
  onClipDuration,
  autoPlay = false,
  suspended = false,
  forcePaused = false,
  selectedSection = 'video',
  onHeadlinePress,
  clipVolume = 1,
  bytesVolume = 1,
  headlineMotion = 'slide',
  news,
  onNewsChange,
  onPlayingChange,
  onAudioCue,
}: FramePlayerProps) {
  const isFocused = useIsFocused();
  const [appActive, setAppActive] = useState(
    AppState.currentState === 'active',
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      setAppActive(next === 'active');
    });
    return () => sub.remove();
  }, []);
  const live = isFocused && appActive && !suspended;

  const frameVideoRef = useRef<VideoRef>(null);
  const [playing, setPlaying] = useState(autoPlay);
  const isPlaying = playing && live && !forcePaused;
  const [time, setTime] = useState(0);
  const [seekToken, setSeekToken] = useState(0);
  const [frameSeconds, setFrameSeconds] = useState(DEFAULT_FRAME_SECONDS);
  // Current position of the frame video itself (drives slot / bar layout).
  const [frameTime, setFrameTime] = useState(FRAME_REST_TIME);

  // ---- canvas geometry -------------------------------------------------
  let canvasW: number;
  let canvasH: number;
  if (aspect === '16:9') {
    canvasW = Math.min(maxWidth, (maxHeight * 16) / 9);
    canvasH = (canvasW * 9) / 16;
  } else {
    canvasH = maxHeight;
    canvasW = Math.min(maxWidth, (canvasH * 9) / 16);
    canvasH = (canvasW * 16) / 9;
  }
  const frameW = canvasW;
  const frameH = frameW / frame.aspectRatio;
  const frameTop = (canvasH - frameH) / 2;

  // The poster is a still of the frame at rest. Keep slot / bar layout on that
  // same moment whenever the poster is showing, otherwise clips drift off the
  // green windows.
  const layout = getFrameLayoutAt(
    frame.id,
    live ? frameTime : FRAME_REST_TIME,
  );
  const restRects = getSlotRestRects(frame.id);

  // ---- timeline --------------------------------------------------------
  const slotLists = frame.slots.map(
    (_, i) => clipsBySlot[String(i)] ?? [],
  );
  const hasClips = slotLists.some(l => l.length > 0);
  const clipsDuration = Math.max(
    0,
    ...slotLists.map(l => slotDuration(l, picture.photoTime)),
  );
  const duration = hasClips ? clipsDuration : frameSeconds;

  const clipSignature = useMemo(() => {
    return frame.slots
      .map((_, i) => {
        const list = clipsBySlot[String(i)] ?? [];
        return `${i}:${list.map(c => c.id).join(',')}`;
      })
      .join('|');
  }, [clipsBySlot, frame.slots]);

  const slot0Pos = locateClip(slotLists[0] ?? [], picture.photoTime, time);
  const topHeadline = currentHeadline(headlines.top, headlineSeconds, time);
  const cueClipRef = useRef<number | null>(null);
  const cueHeadlineRef = useRef<number | null>(null);
  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    const clipIndex = slot0Pos?.index ?? null;
    if (clipIndex != null && cueClipRef.current != null && cueClipRef.current !== clipIndex) {
      onAudioCue?.('whoosh');
    }
    cueClipRef.current = clipIndex;
  }, [isPlaying, onAudioCue, slot0Pos?.index]);
  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    const headlineIndex = topHeadline?.index ?? null;
    if (
      headlineIndex != null &&
      cueHeadlineRef.current != null &&
      cueHeadlineRef.current !== headlineIndex
    ) {
      onAudioCue?.('boom');
    }
    cueHeadlineRef.current = headlineIndex;
  }, [isPlaying, onAudioCue, topHeadline?.index]);

  // Mount slot decoders one-by-one so three 1080p files do not allocate at once.
  const [readySlots, setReadySlots] = useState(0);
  const readySlotsRef = useRef(0);
  readySlotsRef.current = readySlots;
  useEffect(() => {
    if (!live) {
      setReadySlots(0);
      setPlaying(false);
      return;
    }
    const total = frame.slots.length;
    // Stagger only the first mount. Restarting this after every clip add
    // unmounted later slots and made the 3rd clip blink.
    if (readySlotsRef.current >= total && total > 0) {
      setReadySlots(total);
      return;
    }
    setReadySlots(total > 0 ? 1 : 0);
    if (total <= 1) {
      setReadySlots(total);
      return;
    }
    let n = 1;
    const id = setInterval(() => {
      n += 1;
      setReadySlots(n);
      if (n >= total) {
        clearInterval(id);
      }
    }, 220);
    return () => clearInterval(id);
  }, [live, frame.id, frame.slots.length]);

  useEffect(() => {
    if (forcePaused) {
      setPlaying(false);
    }
  }, [forcePaused]);

  useEffect(() => {
    onPlayingChange?.(isPlaying);
  }, [isPlaying, onPlayingChange]);

  const timeRef = useRef(time);
  timeRef.current = time;
  const durationRef = useRef(duration);
  durationRef.current = duration;
  const lastScrubSeekRef = useRef(0);
  const scrubbingRef = useRef(false);

  // Drive the playhead at ~30 fps so the progress bar advances smoothly
  // without re-rendering the whole canvas every display frame.
  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const delta = (now - last) / 1000;
      last = now;
      const next = timeRef.current + delta;
      if (next >= durationRef.current) {
        // Loop the playhead without seeking every slot video. Native `repeat`
        // already wraps single-clip slots; a forced seek was flashing 4K clips.
        timeRef.current = 0;
        setTime(0);
      } else {
        timeRef.current = next;
        setTime(next);
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [isPlaying]);

  // Keep the time inside the range when clips are removed / frame changes.
  useEffect(() => {
    if (time > duration) {
      setTime(0);
      setSeekToken(s => s + 1);
    }
  }, [duration, time]);

  // Restart from the beginning when the frame changes.
  useEffect(() => {
    setTime(0);
    setSeekToken(s => s + 1);
  }, [frame.id]);

  // After camera/gallery add: pause + reset so we don't seek into a heavy
  // camera file while ExoPlayer is still preparing (that was crashing).
  // Skip the first run so `autoPlay` (export preview) still works.
  const prevClipSignatureRef = useRef<string | null>(null);
  useEffect(() => {
    if (prevClipSignatureRef.current === null) {
      prevClipSignatureRef.current = clipSignature;
      return;
    }
    if (prevClipSignatureRef.current === clipSignature) {
      return;
    }
    prevClipSignatureRef.current = clipSignature;
    setPlaying(false);
    timeRef.current = 0;
    setTime(0);
    setSeekToken(s => s + 1);
  }, [clipSignature]);

  const seekFrameVideo = useCallback(
    (seconds: number) => {
      const target = frameSeconds > 0 ? seconds % frameSeconds : 0;
      frameVideoRef.current?.seek(target);
    },
    [frameSeconds],
  );

  /** Visual scrub: update time immediately; throttle expensive video seeks. */
  const onSeek = useCallback(
    (seconds: number) => {
      if (!scrubbingRef.current) {
        scrubbingRef.current = true;
        setPlaying(false);
      }
      timeRef.current = seconds;
      setTime(seconds);
      seekFrameVideo(seconds);

      const now = Date.now();
      if (now - lastScrubSeekRef.current >= SCRUB_SEEK_MS) {
        lastScrubSeekRef.current = now;
        setSeekToken(s => s + 1);
      }
    },
    [seekFrameVideo],
  );

  /** Finger up: snap every slot video to the final scrub position. */
  const onSeekEnd = useCallback(
    (seconds: number) => {
      scrubbingRef.current = false;
      timeRef.current = seconds;
      setTime(seconds);
      setSeekToken(s => s + 1);
      seekFrameVideo(seconds);
    },
    [seekFrameVideo],
  );

  return (
    <View>
      <View style={styles.stage}>
        <View style={styles.glow} pointerEvents="none" />
        <View style={styles.canvasWrap}>
          <View
            style={[
              styles.canvas,
              {width: canvasW, height: canvasH},
            ]}>
            {/* The frame video (green slots are covered by the clips). */}
            <View
              style={[
                styles.frameArea,
                {width: frameW, height: frameH, top: frameTop},
              ]}>
              {live ? (
                <Video
                  ref={frameVideoRef}
                  source={frame.source}
                  style={StyleSheet.absoluteFill}
                  resizeMode="stretch"
                  paused={!isPlaying}
                  muted
                  repeat
                  controls={false}
                  {...SAFE_VIDEO_PROPS}
                  progressUpdateInterval={FRAME_PROGRESS_MS}
                  onProgress={p => setFrameTime(p.currentTime)}
                  onSeek={e => setFrameTime(e.currentTime)}
                  onError={() => undefined}
                  onLoad={meta => {
                    if (meta.duration > 0) {
                      setFrameSeconds(meta.duration);
                    }
                    // Start on a calm moment where the bars and slots are in place.
                    try {
                      frameVideoRef.current?.seek(FRAME_REST_TIME);
                    } catch {
                      // Native seek can throw while the player is still preparing.
                    }
                    setFrameTime(FRAME_REST_TIME);
                  }}
                />
              ) : (
                <Image
                  source={frame.poster}
                  // Local posters report a large intrinsic size. absoluteFill
                  // alone lets that size win on Android, so the still is drawn
                  // bigger than the frame and the green slots show around clips.
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: frameW,
                    height: frameH,
                  }}
                  resizeMode="stretch"
                />
              )}

              {frame.slots.map((staticRect, slot) => {
                // The green area moves/resizes as the frame video plays. The
                // slot is laid out at its rest size and glided with transforms.
                const restRect = restRects[slot] ?? staticRect;
                const rect = layout ? layout.slots[slot] : restRect;
                if (!rect) {
                  return null;
                }
                const clips = slotLists[slot];
                const pos = locateClip(clips, picture.photoTime, time);
                // Small overscan hides the green edge of the key colour.
                const pad = 1.5;
                const toPx = (r: typeof rect) => ({
                  x: r.x * frameW - pad,
                  y: r.y * frameH - pad,
                  width: r.width * frameW + pad * 2,
                  height: r.height * frameH + pad * 2,
                });
                const restPx = toPx(restRect);
                const slotW = restPx.width;
                const slotH = restPx.height;
                const isActive = frame.slots.length > 1 && slot === activeSlot;
                return (
                  <AnimatedSlot
                    key={slot}
                    rest={restPx}
                    target={toPx(rect)}
                    glideMs={GLIDE_MS}
                    onPress={() => onSlotPress(slot)}>
                    {pos && live && slot < readySlots ? (
                      <SlotStage
                        clips={clips}
                        index={pos.index}
                        width={slotW}
                        height={slotH}
                        playing={isPlaying}
                        muted={
                          (slot === 0 ? clipVolume : bytesVolume) <= 0
                        }
                        volume={slot === 0 ? clipVolume : bytesVolume}
                        localTime={pos.localTime}
                        seekToken={seekToken}
                        transition={transition}
                        previewToken={previewToken}
                        picture={picture}
                        onDuration={onClipDuration}
                      />
                    ) : pos ? (
                      <View
                        style={[
                          styles.idleSlot,
                          {width: slotW, height: slotH},
                        ]}>
                        {slotStillUri(clips[pos.index]) ? (
                          <Image
                            source={{uri: slotStillUri(clips[pos.index])}}
                            style={{width: slotW, height: slotH}}
                            resizeMode="cover"
                          />
                        ) : null}
                      </View>
                    ) : (
                      <View
                        style={[
                          styles.emptySlot,
                          {width: slotW, height: slotH},
                        ]}>
                        <View style={styles.emptyPlus}>
                          <Text style={styles.plus}>+</Text>
                        </View>
                        <Text style={styles.emptyText}>
                          {frame.slots.length > 1
                            ? `Tap to add · Slot ${slot + 1}`
                            : 'Tap to add media'}
                        </Text>
                      </View>
                    )}
                    {isActive ? (
                      <View pointerEvents="none" style={styles.activeRing} />
                    ) : null}
                  </AnimatedSlot>
                );
              })}

              {(['top', 'bottom'] as const).map(position => {
                const current = currentHeadline(
                  headlines[position],
                  headlineSeconds,
                  time,
                );
                const scrollerLines = splitNewsLines(news?.scrollerText ?? '');
                const scrollText =
                  scrollerLines.join('   •   ') || current?.text || '';
                const scrollBottom =
                  position === 'bottom' &&
                  !!news?.scrollerEnabled &&
                  !!scrollText;
                // Follow the bar as the frame video resizes / moves it.
                // Only write into a white bar that is empty at this moment.
                const state = layout ? layout[position] : null;
                const bar = state?.rect ?? frame.headlineBars[position];
                const showText = !!current && !!state?.empty;
                const headlineActive = selectedSection === 'headline';
                return (
                  <Pressable
                    key={position}
                    onPress={() => onHeadlinePress?.(position)}
                    style={[
                      styles.headlineBar,
                      {
                        left: bar.x * frameW,
                        top: bar.y * frameH,
                        width: bar.width * frameW,
                        height: bar.height * frameH,
                      },
                      headlineActive && styles.headlineBarActive,
                    ]}>
                    {scrollBottom ? (
                      <BottomScroller
                        text={scrollText}
                        width={bar.width * frameW}
                        height={bar.height * frameH}
                        playing={isPlaying}
                        speed={news?.scrollerSpeed ?? 60}
                      />
                    ) : showText && current ? (
                      <HeadlineBarText
                        index={current.index}
                        text={current.text}
                        width={bar.width * frameW}
                        height={bar.height * frameH}
                        color="#C40018"
                        fontWeight={position === 'top' ? '700' : '900'}
                        animate={isPlaying}
                        motion={headlineMotion}
                      />
                    ) : onHeadlinePress && !current ? (
                      <View pointerEvents="none" style={styles.headlineHint}>
                        <Text style={styles.headlineHintText}>Tap to edit</Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}

              {news?.showTopLabel !== false && news?.labelLeft ? (
                <View style={styles.labelLeft} pointerEvents="none">
                  <Text style={styles.labelText} numberOfLines={1}>
                    {news.labelLeft}
                  </Text>
                </View>
              ) : null}
              {news?.labelRight ? (
                <View style={styles.labelRight} pointerEvents="none">
                  <Text style={styles.labelText} numberOfLines={1}>
                    {news.labelRight}
                  </Text>
                </View>
              ) : null}
              {splitNewsLines(news?.sideHeadlines ?? '').length > 0 ? (
                <View style={styles.sideBox} pointerEvents="none">
                  {splitNewsLines(news?.sideHeadlines ?? '')
                    .slice(0, 5)
                    .map(line => (
                      <Text key={line} style={styles.sideLine} numberOfLines={1}>
                        {line}
                      </Text>
                    ))}
                </View>
              ) : null}
              {news?.locationEnabled && news.locationText ? (
                <MovingLocationBadge
                  text={news.locationText}
                  playing={isPlaying}
                  width={frameW}
                />
              ) : null}
              {news?.reporterEnabled &&
              reporterVisibleAt(news.reporterWhen, time) ? (
                <ReporterCard
                  news={news}
                  canvasW={frameW}
                  canvasH={frameH}
                  interactive={!!onNewsChange}
                  onMove={(reporterOffsetX, reporterOffsetY) =>
                    onNewsChange?.({reporterOffsetX, reporterOffsetY})
                  }
                />
              ) : null}
            </View>
          </View>
        </View>
      </View>

      <View style={styles.transport}>
        <TimelineBar
          playing={isPlaying}
          time={Math.min(time, duration)}
          duration={duration}
          onTogglePlay={() => setPlaying(p => !p)}
          onSeek={onSeek}
          onSeekEnd={onSeekEnd}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollerClip: {
    overflow: 'hidden',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  scrollerText: {
    color: '#C40018',
    fontWeight: '800',
  },
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  glow: {
    position: 'absolute',
    width: '72%',
    height: '70%',
    borderRadius: 40,
    backgroundColor: 'rgba(225, 29, 46, 0.14)',
  },
  canvasWrap: {
    alignItems: 'center',
  },
  canvas: {
    backgroundColor: '#000',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    shadowColor: '#E11D2E',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 10,
  },
  frameArea: {
    position: 'absolute',
    left: 0,
  },
  headlineBar: {
    position: 'absolute',
  },
  headlineBarActive: {
    borderWidth: 2,
    borderColor: Colors.accentSoft,
  },
  headlineHint: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headlineHintText: {
    color: 'rgba(196,0,24,0.55)',
    fontSize: 10,
    fontWeight: '700',
  },
  idleFrame: {
    backgroundColor: '#12080A',
  },
  idleSlot: {
    flex: 1,
    backgroundColor: '#000',
  },
  emptySlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(6,8,12,0.9)',
    gap: 8,
  },
  emptyPlus: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(255,77,94,0.55)',
    backgroundColor: 'rgba(225,29,46,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: {
    color: Colors.accentSoft,
    fontSize: 24,
    fontWeight: '300',
    lineHeight: 26,
    marginTop: -1,
  },
  emptyText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  activeRing: {
    ...StyleSheet.absoluteFill,
    borderWidth: 2,
    borderColor: Colors.accentSoft,
  },
  labelLeft: {
    position: 'absolute',
    left: 8,
    top: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    maxWidth: '38%',
  },
  labelRight: {
    position: 'absolute',
    right: 8,
    top: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    maxWidth: '38%',
  },
  labelText: {
    color: Colors.white,
    fontSize: 9,
    fontWeight: '800',
  },
  locationBadge: {
    position: 'absolute',
    left: 10,
    bottom: '22%',
    backgroundColor: Colors.accentBlue,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    maxWidth: '46%',
  },
  locationText: {
    color: Colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  sideBox: {
    position: 'absolute',
    right: 10,
    top: '24%',
    width: '34%',
    backgroundColor: 'rgba(8,10,16,0.72)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 3,
  },
  sideLine: {
    color: Colors.white,
    fontSize: 9,
    fontWeight: '700',
  },
  transport: {
    backgroundColor: 'rgba(18,21,28,0.95)',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
});
