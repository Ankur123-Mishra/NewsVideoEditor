import type {PictureSettings, TransitionId} from '../../types';
import type {ExportDims, PxRect, SlotMotion} from './frameExportPlan';

export const EXPORT_FPS = 30;
/** Same as the colour of the pure green slots in the frame videos. */
export const FRAME_KEY_COLOR = '0x40D308';
const CANVAS_COLOR = '0x7A0A12';
/** Length of the clip-start transition, as in the live preview. */
const TRANSITION_SECONDS = 0.45;

export interface PlannedClip {
  /** plain file path (no file://) */
  path: string;
  type: 'video' | 'photo';
  /** seconds this clip stays on screen */
  duration: number;
  hasAudio: boolean;
}

export interface PlannedSlot {
  /** where the slot sits while the frame video is at rest */
  rect: PxRect;
  clips: PlannedClip[];
  /** how the slot follows the moving green area of the frame video */
  motion?: SlotMotion | null;
  /** 0 - 1, applied to this slot's clip audio */
  volume?: number;
}

export interface PlannedOverlay {
  path: string;
  /** pixel position, or an ffmpeg x expression */
  x: number | string;
  y: number;
  ranges?: [number, number][];
}

export interface PlannedPhotoOverlay {
  path: string;
  x: number;
  y: number;
  w: number;
  h: number;
  ranges?: [number, number][];
}

export interface PlannedHeadlineImage {
  path: string;
  x: number;
  y: number;
  ranges: [number, number][];
}

export interface VideoEncoder {
  name: string;
  args: string[];
}

export interface FrameExportBuildInput {
  framePath: string;
  dims: ExportDims;
  duration: number;
  slots: PlannedSlot[];
  transition: TransitionId;
  picture: PictureSettings;
  headlineImages: PlannedHeadlineImage[];
  overlays?: PlannedOverlay[];
  photoOverlays?: PlannedPhotoOverlay[];
  outputPath: string;
  encoder: VideoEncoder;
}

const sec = (n: number) => n.toFixed(3);

function pictureFilter(p: PictureSettings): string {
  // This app's ffmpeg build has no `eq` filter. Brightness / contrast /
  // saturation have to use filters that are actually linked in.
  const parts: string[] = [];
  const brightness = (p.brightness - 1) * 0.4;
  if (Math.abs(brightness) > 0.001) {
    const offset = Math.round(brightness * 255);
    parts.push(`lutyuv=y='clip(val${offset >= 0 ? '+' : ''}${offset},0,255)'`);
  }
  if (Math.abs(p.contrast - 1) > 0.001) {
    parts.push(
      `lutyuv=y='clip((val-128)*${p.contrast.toFixed(3)}+128,0,255)'`,
    );
  }
  if (Math.abs(p.color - 1) > 0.001) {
    parts.push(`hue=s=${p.color.toFixed(3)}`);
  }
  return parts.length > 0 ? `,${parts.join(',')}` : '';
}

interface Segment {
  clip: PlannedClip;
  duration: number;
  /** a single clip is looped by the demuxer instead of being repeated */
  loop: boolean;
}

/** Clips in play order, repeated until they cover the whole video. */
function planSegments(clips: PlannedClip[], total: number): Segment[] {
  if (clips.length === 1) {
    return [{clip: clips[0], duration: total, loop: true}];
  }
  const segments: Segment[] = [];
  let covered = 0;
  while (covered < total - 0.001) {
    for (const clip of clips) {
      segments.push({clip, duration: clip.duration, loop: false});
      covered += clip.duration;
      if (covered >= total - 0.001) {
        break;
      }
    }
  }
  return segments;
}

const num = (n: number) => n.toFixed(3);

/**
 * ffmpeg expression for a value that moves linearly between keyframes,
 * repeating with the frame video. Written as a flat sum of clamped ramps so
 * the expression never nests deeply.
 */
function motionExpr(
  keys: {t: number; v: number}[],
  period: number,
  round: 'none' | 'even' = 'none',
): string {
  // `t` is NaN while ffmpeg configures the filter; treat it as 0 then.
  const T = `mod(if(isnan(t),0,t),${num(period)})`;
  let expr = num(keys[0].v);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    const delta = b.v - a.v;
    const span = b.t - a.t;
    if (Math.abs(delta) < 0.0005 || span <= 0.0001) {
      continue;
    }
    expr += `+(${num(delta)})*clip((${T}-${num(a.t)})/${num(span)},0,1)`;
  }
  return round === 'even' ? `max(2,trunc((${expr})/2)*2)` : `(${expr})`;
}

/** Easing used by the preview transitions: 1 - (1 - p)^3. */
const EASE = `(1-pow(1-min(1,t/${TRANSITION_SECONDS}),3))`;

/**
 * Builds the ffmpeg arguments for a frame-editor export.
 *
 * Layers, bottom to top:
 *  1. canvas colour
 *  2. the clips of every slot (cover-fitted, looped, with transitions)
 *  3. the frame video with its green key colour removed
 *  4. headline text images, switched on / off by time
 */
export function buildFrameExportArgs(input: FrameExportBuildInput): {
  args: string[];
  hasAudio: boolean;
} {
  const {dims, duration} = input;
  const D = sec(duration);
  const args: string[] = ['-y', '-threads', '2'];
  const filters: string[] = [];
  let inputCount = 0;

  const addInput = (pre: string[], path: string): number => {
    args.push(...pre, '-i', path);
    return inputCount++;
  };

  // ---- 0: frame video -----------------------------------------------
  const frameIdx = addInput(['-stream_loop', '-1'], input.framePath);
  filters.push(
    `color=c=${CANVAS_COLOR}:s=${dims.width}x${dims.height}:r=${EXPORT_FPS}:d=${D}[bg]`,
  );
  filters.push(
    `[${frameIdx}:v]fps=${EXPORT_FPS},colorkey=${FRAME_KEY_COLOR}:0.3:0.1,` +
      `scale=${dims.width}:${dims.frameHeight},setsar=1,format=yuva420p[frm]`,
  );

  let current = 'bg';
  let layer = 0;
  const stack = (
    label: string,
    x: number | string,
    y: number | string,
    extra = '',
  ) => {
    const next = `L${layer++}`;
    const ox =
      typeof x === 'string' && /[^0-9.-]/.test(x) ? `x='${x}'` : `x=${x}`;
    const oy =
      typeof y === 'string' && /[^0-9.-]/.test(String(y)) ? `y='${y}'` : `y=${y}`;
    filters.push(`[${current}][${label}]overlay=${ox}:${oy}${extra}[${next}]`);
    current = next;
  };

  // ---- clips ---------------------------------------------------------
  const eq = pictureFilter(input.picture);

  input.slots.forEach((slot, si) => {
    if (slot.clips.length === 0) {
      return;
    }
    const {w, h} = slot.rect;
    const segments = planSegments(slot.clips, duration);
    const segLabels: string[] = [];
    const useTransition = segments.length > 1 && input.transition !== 'cut';

    segments.forEach((seg, k) => {
      const d = sec(seg.duration);
      const {clip} = seg;
      const pre: string[] = [];
      if (clip.type === 'photo') {
        pre.push('-loop', '1', '-framerate', String(EXPORT_FPS), '-t', d);
      } else if (seg.loop) {
        pre.push('-stream_loop', '-1');
      }
      const idx = addInput(pre, clip.path);

      const chain =
        `[${idx}:v]fps=${EXPORT_FPS},` +
        `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},` +
        `setsar=1,format=yuv420p${eq},trim=duration=${d},setpts=PTS-STARTPTS`;

      const label = `c${si}_${k}`;
      const transition = useTransition && k > 0 ? input.transition : 'cut';
      const raw = `${label}r`;
      const base = `bk${si}_${k}`;
      const blackBase = `color=c=black:s=${w}x${h}:r=${EXPORT_FPS}:d=${d}[${base}]`;

      switch (transition) {
        case 'fade':
          filters.push(
            `${chain},fade=t=in:st=0:d=${TRANSITION_SECONDS}[${label}]`,
          );
          break;
        case 'dip_black':
          filters.push(`${chain},fade=t=in:st=0.18:d=0.27[${label}]`);
          break;
        case 'flash':
          filters.push(
            `${chain},fade=t=in:st=0:d=${TRANSITION_SECONDS}:color=white[${label}]`,
          );
          break;
        case 'slide':
          filters.push(
            `${chain}[${raw}]`,
            blackBase,
            `[${base}][${raw}]overlay=x='${w}*(1-${EASE})':y=0:shortest=1[${label}]`,
          );
          break;
        case 'push_up':
          filters.push(
            `${chain}[${raw}]`,
            blackBase,
            `[${base}][${raw}]overlay=x=0:y='${h}*(1-${EASE})':shortest=1[${label}]`,
          );
          break;
        case 'zoom':
          // scale 0.5 -> 1 while fading in from black
          filters.push(
            `${chain},fade=t=in:st=0:d=${TRANSITION_SECONDS},` +
              `scale=w='trunc(${w}*(0.5+0.5*${EASE})/2)*2':` +
              `h='trunc(${h}*(0.5+0.5*${EASE})/2)*2':eval=frame[${raw}]`,
            blackBase,
            `[${base}][${raw}]overlay=x='(W-w)/2':y='(H-h)/2':shortest=1[${label}]`,
          );
          break;
        default:
          filters.push(`${chain}[${label}]`);
          break;
      }
      segLabels.push(label);
    });

    const slotLabel = `slot${si}`;
    if (segLabels.length === 1) {
      filters.push(
        `[${segLabels[0]}]trim=duration=${D},setpts=PTS-STARTPTS[${slotLabel}]`,
      );
    } else {
      filters.push(
        `${segLabels.map(l => `[${l}]`).join('')}concat=n=${segLabels.length}:v=1:a=0,` +
          `trim=duration=${D},setpts=PTS-STARTPTS[${slotLabel}]`,
      );
    }
    const motion = slot.motion;
    if (motion && motion.keys.length > 1) {
      // The green area of the frame video moves / resizes: stretch and move
      // the clip with it (same as the live preview).
      const k = (pick: 'x' | 'y' | 'w' | 'h') =>
        motion.keys.map(key => ({t: key.t, v: key[pick]}));
      const moving = `${slotLabel}m`;
      filters.push(
        `[${slotLabel}]scale=` +
          `w='${motionExpr(k('w'), motion.period, 'even')}':` +
          `h='${motionExpr(k('h'), motion.period, 'even')}':eval=frame,` +
          `setsar=1[${moving}]`,
      );
      stack(
        moving,
        `'${motionExpr(k('x'), motion.period)}'`,
        `'${motionExpr(k('y'), motion.period)}'`,
      );
    } else {
      stack(slotLabel, slot.rect.x, slot.rect.y);
    }
  });

  // ---- frame video on top (green area keyed out) --------------------
  stack('frm', 0, dims.frameY);

  // ---- headlines -----------------------------------------------------
  input.headlineImages.forEach((img, i) => {
    const idx = addInput(
      ['-loop', '1', '-framerate', String(EXPORT_FPS), '-t', D],
      img.path,
    );
    const enable = img.ranges
      .map(([a, b]) => `between(t,${a.toFixed(2)},${b.toFixed(2)})`)
      .join('+');
    filters.push(`[${idx}:v]format=yuva420p[hl${i}]`);
    stack(`hl${i}`, img.x, img.y, `:enable='${enable}'`);
  });

  input.overlays?.forEach((overlay, i) => {
    const idx = addInput(
      ['-loop', '1', '-framerate', String(EXPORT_FPS), '-t', D],
      overlay.path,
    );
    filters.push(`[${idx}:v]format=yuva420p[ov${i}]`);
    const enable = overlay.ranges?.length
      ? `:enable='${overlay.ranges
          .map(([a, b]) => `between(t,${a.toFixed(2)},${b.toFixed(2)})`)
          .join('+')}'`
      : '';
    stack(`ov${i}`, overlay.x, overlay.y, enable);
  });

  input.photoOverlays?.forEach((photo, i) => {
    const idx = addInput(['-loop', '1', '-t', D], photo.path);
    filters.push(
      `[${idx}:v]scale=${photo.w}:${photo.h}:force_original_aspect_ratio=increase,` +
        `crop=${photo.w}:${photo.h},format=yuva420p[ph${i}]`,
    );
    const enable = photo.ranges?.length
      ? `:enable='${photo.ranges
          .map(([a, b]) => `between(t,${a.toFixed(2)},${b.toFixed(2)})`)
          .join('+')}'`
      : '';
    stack(`ph${i}`, photo.x, photo.y, enable);
  });

  filters.push(`[${current}]format=yuv420p[vout]`);

  // ---- audio ---------------------------------------------------------
  const slotAudio: string[] = [];
  input.slots.forEach((slot, si) => {
    const vol = slot.volume ?? 1;
    if (vol <= 0 || slot.clips.length === 0) {
      return;
    }
    const segments = planSegments(slot.clips, duration);
    const labels: string[] = [];
    let anyAudio = false;
    segments.forEach((seg, k) => {
      const d = sec(seg.duration);
      const aLabel = `sa${si}_${k}`;
      if (seg.clip.type === 'video' && seg.clip.hasAudio) {
        const idx = addInput(
          seg.loop ? ['-stream_loop', '-1'] : [],
          seg.clip.path,
        );
        filters.push(
          `[${idx}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,` +
            `apad=whole_dur=${d},atrim=duration=${d},asetpts=PTS-STARTPTS[${aLabel}]`,
        );
        anyAudio = true;
      } else {
        filters.push(
          `anullsrc=r=44100:cl=stereo,atrim=duration=${d},asetpts=PTS-STARTPTS[${aLabel}]`,
        );
      }
      labels.push(aLabel);
    });
    if (!anyAudio || labels.length === 0) {
      return;
    }
    const joined = `slotA${si}`;
    if (labels.length === 1) {
      filters.push(
        `[${labels[0]}]volume=${vol.toFixed(2)},apad=whole_dur=${D},atrim=duration=${D}[${joined}]`,
      );
    } else {
      filters.push(
        `${labels.map(l => `[${l}]`).join('')}concat=n=${labels.length}:v=0:a=1,` +
          `volume=${vol.toFixed(2)},apad=whole_dur=${D},atrim=duration=${D}[${joined}]`,
      );
    }
    slotAudio.push(joined);
  });

  const hasAudio = slotAudio.length > 0;
  if (hasAudio) {
    if (slotAudio.length === 1) {
      filters.push(`[${slotAudio[0]}]atrim=duration=${D}[aout]`);
    } else {
      filters.push(
        `${slotAudio.map(l => `[${l}]`).join('')}amix=inputs=${slotAudio.length}:duration=first:dropout_transition=0:normalize=0,` +
          `atrim=duration=${D}[aout]`,
      );
    }
  }

  args.push('-filter_complex', filters.join(';'));
  args.push('-map', '[vout]');
  if (hasAudio) {
    args.push('-map', '[aout]', '-c:a', 'aac', '-b:a', '128k');
  } else {
    args.push('-an');
  }
  args.push(
    ...input.encoder.args,
    '-pix_fmt',
    'yuv420p',
    '-r',
    String(EXPORT_FPS),
    '-t',
    D,
    '-movflags',
    '+faststart',
    input.outputPath,
  );

  return {args, hasAudio};
}
