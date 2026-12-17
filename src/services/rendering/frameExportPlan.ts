import type {FrameDefinition} from '../../frames/frames';
import {
  getBarEmptySegments,
  getFrameVideoDuration,
  getSlotKeyframes,
  getSlotRestRects,
  type SlotKeyframe,
} from '../../frames/layouts';
import {slotDuration} from '../../frames/timeline';
import type {
  FrameAspect,
  FrameClip,
  FrameExportQuality,
  FrameHeadlines,
  HeadlinePosition,
  RectLayout,
} from '../../types';

export interface QualityOption {
  id: FrameExportQuality;
  label: string;
  hint: string;
  /** short side of the exported video in pixels */
  shortSide: number;
  bitrate: string;
}

export const QUALITY_OPTIONS: QualityOption[] = [
  {id: '480p', label: '480p', hint: 'Small file', shortSide: 480, bitrate: '2M'},
  {id: '720p', label: '720p', hint: 'HD', shortSide: 720, bitrate: '4M'},
  {
    id: '1080p',
    label: '1080p',
    hint: 'Full HD',
    shortSide: 1080,
    bitrate: '8M',
  },
];

export const DEFAULT_QUALITY: FrameExportQuality = '720p';

export function getQualityOption(id: FrameExportQuality): QualityOption {
  return QUALITY_OPTIONS.find(q => q.id === id) ?? QUALITY_OPTIONS[1];
}

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

export interface ExportDims {
  width: number;
  height: number;
  /** the frame video is stretched to full width and centred vertically */
  frameY: number;
  frameHeight: number;
}

export function getExportDims(
  aspect: FrameAspect,
  quality: FrameExportQuality,
  frameAspectRatio: number,
): ExportDims {
  const short = getQualityOption(quality).shortSide;
  const width = aspect === '16:9' ? even((short * 16) / 9) : even(short);
  const height = aspect === '16:9' ? even(short) : even((short * 16) / 9);
  const frameHeight = Math.min(height, even(width / frameAspectRatio));
  const frameY = Math.max(0, Math.round((height - frameHeight) / 4) * 2);
  return {width, height, frameY, frameHeight};
}

export interface PxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const SLOT_PAD = 2;

/**
 * Where a clip slot sits in the exported video while the frame is at rest
 * (even pixel values). While the frame video animates, the slot follows the
 * green area - see `getSlotMotions`.
 */
export function getSlotPixelRects(
  frame: FrameDefinition,
  dims: ExportDims,
): (PxRect | null)[] {
  const PAD = SLOT_PAD;
  return getSlotRestRects(frame.id).map(r => {
    if (!r) {
      return null;
    }
    const x0 = Math.max(0, Math.floor((r.x * dims.width) / 2) * 2 - PAD);
    const y0 = Math.max(
      0,
      dims.frameY + Math.floor((r.y * dims.frameHeight) / 2) * 2 - PAD,
    );
    const x1 = Math.min(
      dims.width,
      Math.ceil(((r.x + r.width) * dims.width) / 2) * 2 + PAD,
    );
    const y1 = Math.min(
      dims.height,
      dims.frameY +
        Math.ceil(((r.y + r.height) * dims.frameHeight) / 2) * 2 +
        PAD,
    );
    return {x: x0, y: y0, w: even(x1 - x0), h: even(y1 - y0)};
  });
}

export interface SlotMotionKey {
  /** seconds inside the frame video */
  t: number;
  /** where the slot is at that moment, in export pixels */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SlotMotion {
  /** length of the frame video; the keys repeat with this period */
  period: number;
  keys: SlotMotionKey[];
}

/**
 * How every slot moves / resizes while the frame video plays, so the clip
 * follows the green area exactly like in the live preview. `null` = the slot
 * never moves. Positions are relative to the rest rect from
 * `getSlotPixelRects`, so at rest nothing is re-scaled.
 */
/** Keep ffmpeg motion expressions small enough for mobile exports. */
function thinMotionKeys(keys: SlotKeyframe[], minDt = 0.2): SlotKeyframe[] {
  if (keys.length <= 2) {
    return keys;
  }
  const out: SlotKeyframe[] = [keys[0]];
  for (let i = 1; i < keys.length - 1; i++) {
    if (keys[i].t - out[out.length - 1].t >= minDt) {
      out.push(keys[i]);
    }
  }
  out.push(keys[keys.length - 1]);
  return out;
}

export function getSlotMotions(
  frame: FrameDefinition,
  dims: ExportDims,
  rects: (PxRect | null)[],
): (SlotMotion | null)[] {
  const rest = getSlotRestRects(frame.id);
  const keyframes = getSlotKeyframes(frame.id);
  const period = getFrameVideoDuration(frame.id);
  return rects.map((base, i) => {
    const r0 = rest[i];
    const frames = thinMotionKeys(keyframes[i] ?? []);
    if (!base || !r0 || frames.length < 2 || period <= 0) {
      return null;
    }
    let moves = false;
    const keys = frames.map(k => {
      const key: SlotMotionKey = {
        t: k.t,
        x: base.x + (k.rect.x - r0.x) * dims.width,
        y: base.y + (k.rect.y - r0.y) * dims.frameHeight,
        w: base.w + (k.rect.width - r0.width) * dims.width,
        h: base.h + (k.rect.height - r0.height) * dims.frameHeight,
      };
      if (
        Math.abs(key.x - base.x) > 0.5 ||
        Math.abs(key.y - base.y) > 0.5 ||
        Math.abs(key.w - base.w) > 0.5 ||
        Math.abs(key.h - base.h) > 0.5
      ) {
        moves = true;
      }
      return key;
    });
    return moves ? {period, keys} : null;
  });
}

/** Length of the finished video (same rule as the live preview). */
export function getExportDuration(
  slots: FrameClip[][],
  photoTime: number,
): number {
  return Math.max(0, ...slots.map(list => slotDuration(list, photoTime)));
}

/* ------------------------------------------------------------------ */
/* Headlines                                                            */
/* ------------------------------------------------------------------ */

export interface HeadlinePlanItem {
  position: HeadlinePosition;
  text: string;
  /** time ranges (seconds, whole video) in which this headline is shown */
  ranges: [number, number][];
}

export interface HeadlineBarPlan {
  position: HeadlinePosition;
  /** pixel position / size of the white bar area the text is written into */
  rect: PxRect;
  items: HeadlinePlanItem[];
}

function intersectAll(rects: RectLayout[]): RectLayout | null {
  let cur: RectLayout | null = rects[0] ?? null;
  for (let i = 1; cur && i < rects.length; i++) {
    const r = rects[i];
    const x0 = Math.max(cur.x, r.x);
    const y0 = Math.max(cur.y, r.y);
    const x1 = Math.min(cur.x + cur.width, r.x + r.width);
    const y1 = Math.min(cur.y + cur.height, r.y + r.height);
    cur = x1 > x0 && y1 > y0 ? {x: x0, y: y0, width: x1 - x0, height: y1 - y0} : null;
  }
  return cur;
}

function contains(outer: RectLayout, inner: RectLayout, eps = 0.004): boolean {
  return (
    inner.x >= outer.x - eps &&
    inner.y >= outer.y - eps &&
    inner.x + inner.width <= outer.x + outer.width + eps &&
    inner.y + inner.height <= outer.y + outer.height + eps
  );
}

const MAX_RANGES_PER_HEADLINE = 120;

/**
 * Works out when (and where) every headline is visible in the export. Same
 * rules as the preview: headlines rotate every `secondsEach` and are only
 * written while the white bar of the frame video is empty.
 */
export function planHeadlines(
  frame: FrameDefinition,
  headlines: FrameHeadlines,
  secondsEach: number,
  duration: number,
  dims: ExportDims,
): HeadlineBarPlan[] {
  const frameSeconds = getFrameVideoDuration(frame.id);
  if (frameSeconds <= 0 || duration <= 0 || secondsEach <= 0) {
    return [];
  }
  const plans: HeadlineBarPlan[] = [];

  (['top', 'bottom'] as const).forEach(position => {
    const texts = headlines[position]
      .map(h => h.text.trim())
      .filter(t => t.length > 0);
    if (texts.length === 0) {
      return;
    }
    const segments = getBarEmptySegments(frame.id, position);
    if (segments.length === 0) {
      return;
    }
    const long = segments.filter(s => s.end - s.start >= 1);
    let base: RectLayout | null = long.length
      ? intersectAll(long.map(s => s.rect))
      : null;
    if (!base || base.width < 0.1 || base.height < 0.04) {
      const longest = [...segments].sort(
        (a, b) => b.end - b.start - (a.end - a.start),
      )[0];
      base = longest.rect;
    }
    const usable = segments.filter(s => contains(s.rect, base as RectLayout));
    if (usable.length === 0) {
      return;
    }

    const perText: [number, number][][] = texts.map(() => []);
    for (let loop = 0; loop * frameSeconds < duration; loop++) {
      const offset = loop * frameSeconds;
      for (const seg of usable) {
        const a = offset + seg.start;
        const b = Math.min(offset + seg.end, duration);
        if (b - a < 0.05) {
          continue;
        }
        for (
          let k = Math.floor(a / secondsEach);
          k * secondsEach < b;
          k++
        ) {
          const from = Math.max(a, k * secondsEach);
          const to = Math.min(b, (k + 1) * secondsEach);
          if (to - from < 0.05) {
            continue;
          }
          perText[k % texts.length].push([from, to]);
        }
      }
    }

    const items: HeadlinePlanItem[] = [];
    texts.forEach((text, i) => {
      const ranges = perText[i].slice(0, MAX_RANGES_PER_HEADLINE);
      if (ranges.length > 0) {
        items.push({position, text, ranges});
      }
    });
    if (items.length === 0) {
      return;
    }

    plans.push({
      position,
      items,
      rect: {
        x: Math.round(base.x * dims.width),
        y: dims.frameY + Math.round(base.y * dims.frameHeight),
        w: Math.max(2, Math.round(base.width * dims.width)),
        h: Math.max(2, Math.round(base.height * dims.frameHeight)),
      },
    });
  });

  return plans;
}
