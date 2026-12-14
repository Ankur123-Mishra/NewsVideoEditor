import type {FrameClip} from '../types';

const FALLBACK_VIDEO_SECONDS = 3;

export function clipDuration(clip: FrameClip, photoTime: number): number {
  if (clip.type === 'photo') {
    return photoTime;
  }
  return clip.duration > 0 ? clip.duration : FALLBACK_VIDEO_SECONDS;
}

export function slotDuration(clips: FrameClip[], photoTime: number): number {
  return clips.reduce((sum, c) => sum + clipDuration(c, photoTime), 0);
}

export interface ClipPosition {
  index: number;
  /** seconds into the current clip */
  localTime: number;
}

/** Which clip of a slot is on screen at timeline time `t` (loops the slot). */
export function locateClip(
  clips: FrameClip[],
  photoTime: number,
  t: number,
): ClipPosition | null {
  const total = slotDuration(clips, photoTime);
  if (clips.length === 0 || total <= 0) {
    return null;
  }
  let remaining = t % total;
  for (let i = 0; i < clips.length; i++) {
    const d = clipDuration(clips[i], photoTime);
    if (remaining < d) {
      return {index: i, localTime: remaining};
    }
    remaining -= d;
  }
  return {index: clips.length - 1, localTime: 0};
}

export interface HeadlineAt {
  /** position among the non-empty headlines */
  index: number;
  text: string;
}

/**
 * Headline on screen at timeline time `t`. Headlines play one after another,
 * each for `secondsEach`, and start over until the video ends.
 */
export function currentHeadline(
  items: {text: string}[],
  secondsEach: number,
  t: number,
): HeadlineAt | null {
  const filled = items.filter(h => h.text.trim().length > 0);
  if (filled.length === 0 || secondsEach <= 0) {
    return null;
  }
  const index = Math.floor(t / secondsEach) % filled.length;
  return {index, text: filled[index].text.trim()};
}
