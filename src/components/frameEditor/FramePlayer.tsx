import React, {useCallback, useEffect, useRef, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import Video, {type VideoRef} from 'react-native-video';
import {SlotPlayer} from './SlotPlayer';
import {HeadlineBarText} from './HeadlineBarText';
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
  PictureSettings,
  TransitionId,
} from '../../types';
import {Colors} from '../../constants/theme';

const GOLD = Colors.accentGold;
/** Playhead / progress-bar update cadence (~30 fps). */
const TICK_MS = 33;
/** How often slot videos are re-sought while the user is dragging the bar. */
const SCRUB_SEEK_MS = 80;
/** Frame-video position update interval; slots glide between updates. */
const FRAME_PROGRESS_MS = 33;
const GLIDE_MS = FRAME_PROGRESS_MS;
const DEFAULT_FRAME_SECONDS = 15;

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
  /** start playing as soon as the player is shown */
  autoPlay?: boolean;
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
  autoPlay = false,
}: FramePlayerProps) {
  const frameVideoRef = useRef<VideoRef>(null);
  const [playing, setPlaying] = useState(autoPlay);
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

  const layout = getFrameLayoutAt(frame.id, frameTime);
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

  const timeRef = useRef(time);
  timeRef.current = time;
  const durationRef = useRef(duration);
  durationRef.current = duration;
  const lastScrubSeekRef = useRef(0);
  const scrubbingRef = useRef(false);

  // Drive the playhead at ~30 fps so the progress bar advances smoothly
  // without re-rendering the whole canvas every display frame.
  useEffect(() => {
    if (!playing) {
      return;
    }
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const delta = (now - last) / 1000;
      last = now;
      const next = timeRef.current + delta;
      if (next >= durationRef.current) {
        timeRef.current = 0;
        setTime(0);
        setSeekToken(s => s + 1);
      } else {
        timeRef.current = next;
        setTime(next);
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [playing]);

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
            <Video
              ref={frameVideoRef}
              source={frame.source}
              style={StyleSheet.absoluteFill}
              resizeMode="stretch"
              paused={!playing}
              muted
              repeat
              controls={false}
              // Several videos play at once; without this Android lets them
              // steal audio focus from each other and pauses the frame video.
              disableFocus
              progressUpdateInterval={FRAME_PROGRESS_MS}
              onProgress={p => setFrameTime(p.currentTime)}
              onSeek={e => setFrameTime(e.currentTime)}
              onLoad={meta => {
                if (meta.duration > 0) {
                  setFrameSeconds(meta.duration);
                }
                // Start on a calm moment where the bars and slots are in place.
                frameVideoRef.current?.seek(FRAME_REST_TIME);
                setFrameTime(FRAME_REST_TIME);
              }}
            />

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
                  {pos ? (
                    <SlotPlayer
                      key={clips[pos.index].id}
                      clip={clips[pos.index]}
                      width={slotW}
                      height={slotH}
                      playing={playing}
                      muted={slot !== 0}
                      localTime={pos.localTime}
                      seekToken={seekToken}
                      transition={transition}
                      previewToken={previewToken}
                      picture={picture}
                    />
                  ) : (
                    <View style={styles.emptySlot}>
                      <Text style={styles.plus}>+</Text>
                      <Text style={styles.emptyText}>
                        {frame.slots.length > 1
                          ? `Add clip ${slot + 1}`
                          : 'Add clip'}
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
              if (!current) {
                return null;
              }
              // Only write into a white bar that is empty at this moment, and
              // follow the bar as the frame video resizes / moves it.
              const state = layout ? layout[position] : null;
              if (!state || !state.empty) {
                return null;
              }
              const bar = state.rect;
              return (
                <View
                  key={position}
                  pointerEvents="none"
                  style={[
                    styles.headlineBar,
                    {
                      left: bar.x * frameW,
                      top: bar.y * frameH,
                    },
                  ]}>
                  <HeadlineBarText
                    index={current.index}
                    text={current.text}
                    width={bar.width * frameW}
                    height={bar.height * frameH}
                    color="#C40018"
                    fontWeight={position === 'top' ? '700' : '900'}
                    animate={playing}
                  />
                </View>
              );
            })}
          </View>
        </View>
      </View>

      <TimelineBar
        playing={playing}
        time={Math.min(time, duration)}
        duration={duration}
        onTogglePlay={() => setPlaying(p => !p)}
        onSeek={onSeek}
        onSeekEnd={onSeekEnd}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  canvasWrap: {
    alignItems: 'center',
    marginBottom: 6,
  },
  canvas: {
    backgroundColor: '#7A0A12',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  frameArea: {
    position: 'absolute',
    left: 0,
  },
  headlineBar: {
    position: 'absolute',
  },
  emptySlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10,15,24,0.82)',
  },
  plus: {
    color: GOLD,
    fontSize: 26,
    fontWeight: '300',
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  activeRing: {
    ...StyleSheet.absoluteFill,
    borderWidth: 2,
    borderColor: GOLD,
  },
});
