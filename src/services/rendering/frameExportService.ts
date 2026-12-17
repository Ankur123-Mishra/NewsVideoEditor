import {Image, Platform} from 'react-native';
import RNFS from 'react-native-fs';
import {CameraRoll} from '@react-native-camera-roll/camera-roll';
import {
  FFmpegKit,
  FFprobeKit,
  ReturnCode,
} from '@wekor/ffmpeg-kit-react-native';
import {getFrame, type FrameDefinition} from '../../frames/frames';
import type {HeadlineImageSpec} from '../../components/frameEditor/HeadlineImageRenderer';
import type {FrameEditorState, FrameExportQuality} from '../../types';
import {createId} from '../../utils/id';
import {
  ensureAppFolders,
  getFolderPath,
  toFilePath,
} from '../storage/fileStorage';
import {requestSaveToGalleryPermission} from '../permissions/mediaPermissions';
import {
  buildFrameExportArgs,
  type PlannedClip,
  type PlannedHeadlineImage,
  type PlannedSlot,
  type VideoEncoder,
} from './frameExportCommand';
import {
  getExportDims,
  getExportDuration,
  getQualityOption,
  getSlotMotions,
  getSlotPixelRects,
  planHeadlines,
} from './frameExportPlan';

export class ExportCancelledError extends Error {
  constructor() {
    super('Export cancelled.');
    this.name = 'ExportCancelledError';
  }
}

export interface FrameExportResult {
  /** file:// path of the MP4 inside the app */
  filePath: string;
  width: number;
  height: number;
  duration: number;
  quality: FrameExportQuality;
}

export interface FrameExportOptions {
  state: FrameEditorState;
  quality: FrameExportQuality;
  /** paints a headline on a white bar and returns the PNG path */
  renderHeadline: (spec: HeadlineImageSpec) => Promise<string>;
  /** 0 - 1 */
  onProgress?: (progress: number) => void;
  onStage?: (label: string) => void;
}

const even = (n: number) => Math.max(2, Math.ceil(n / 2) * 2);

/** Hardware encoder first; the plain MPEG-4 encoder is the safety net. */
function getEncoders(bitrate: string): VideoEncoder[] {
  const hardware =
    Platform.OS === 'ios' ? 'h264_videotoolbox' : 'h264_mediacodec';
  return [
    {name: hardware, args: ['-c:v', hardware, '-b:v', bitrate]},
    {name: 'mpeg4', args: ['-c:v', 'mpeg4', '-b:v', bitrate]},
  ];
}

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

/** FFmpeg needs a real file for the (bundled) frame video. */
async function resolveFrameVideoPath(frame: FrameDefinition): Promise<string> {
  const asset = Image.resolveAssetSource(frame.source);
  const uri = asset?.uri;
  if (!uri) {
    throw new Error(`Frame video "${frame.name}" could not be found.`);
  }
  // Release builds on iOS: the video already is a file in the app bundle.
  if (uri.startsWith('file://') || uri.startsWith('/')) {
    return toFilePath(uri);
  }

  const dest = `${getFolderPath('overlays')}/${frame.id}.mp4`;
  if (!__DEV__ && (await RNFS.exists(dest))) {
    const stat = await RNFS.stat(dest);
    if (Number(stat.size) > 0) {
      return dest;
    }
  }
  if (await RNFS.exists(dest)) {
    await RNFS.unlink(dest);
  }

  if (/^https?:\/\//.test(uri)) {
    // Debug builds: the video is served by Metro.
    const result = await RNFS.downloadFile({fromUrl: uri, toFile: dest})
      .promise;
    if (result.statusCode >= 400) {
      throw new Error(`Could not load the frame video (${result.statusCode}).`);
    }
  } else if (Platform.OS === 'android') {
    // Release builds on Android: the video is an android raw resource.
    await RNFS.copyFileRes(uri.endsWith('.mp4') ? uri : `${uri}.mp4`, dest);
  } else {
    throw new Error('Unsupported frame video location.');
  }
  return dest;
}

async function hasAudioTrack(path: string): Promise<boolean> {
  try {
    const session = await FFprobeKit.getMediaInformation(path);
    const info = session.getMediaInformation();
    return (
      info?.getStreams().some(s => s.getType() === 'audio') ?? false
    );
  } catch {
    return false;
  }
}

interface RunResult {
  ok: boolean;
  cancelled: boolean;
  logs: string;
}

function runFFmpeg(
  args: string[],
  onTime: (ms: number) => void,
): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    try {
      FFmpegKit.executeWithArgumentsAsync(
        args,
        async session => {
          try {
            const code = await session.getReturnCode();
            const ok = ReturnCode.isSuccess(code);
            const cancelled = ReturnCode.isCancel(code);
            const logs = ok ? '' : await session.getAllLogsAsString();
            resolve({ok, cancelled, logs: logs ?? ''});
          } catch (e) {
            reject(e);
          }
        },
        undefined,
        stats => {
          try {
            onTime(stats.getTime());
          } catch {
            // Progress callbacks must never tear down the export.
          }
        },
      ).catch(reject);
    } catch (e) {
      reject(e);
    }
  });
}

async function releasePlayers(): Promise<void> {
  // Give the UI a beat to unmount preview players before FFmpeg starts
  // decoding the same files. Overlapping decoders is a common OOM.
  await new Promise<void>(resolve => setTimeout(resolve, 450));
}

export async function cancelFrameExport(): Promise<void> {
  await FFmpegKit.cancel();
}

/* ------------------------------------------------------------------ */
/* Export                                                               */
/* ------------------------------------------------------------------ */

/**
 * Renders the frame editor project (frame video, clips, headlines, picture
 * settings, transition) to an MP4 in the chosen quality and saves it to the
 * gallery.
 */
export async function exportFrameVideo(
  options: FrameExportOptions,
): Promise<FrameExportResult> {
  const {state, quality} = options;
  const report = (p: number) => options.onProgress?.(Math.min(1, Math.max(0, p)));
  const stage = (label: string) => options.onStage?.(label);

  const frame = getFrame(state.frameId);
  const slotLists = frame.slots.map(
    (_, i) => state.clipsBySlot[String(i)] ?? [],
  );
  const duration = getExportDuration(slotLists, state.picture.photoTime);
  if (duration <= 0) {
    throw new Error('Add at least one video or photo before exporting.');
  }

  stage('Preparing…');
  report(0.02);
  await releasePlayers();
  if (!(await requestSaveToGalleryPermission())) {
    throw new Error('Gallery save permission was denied.');
  }
  await ensureAppFolders();

  const qualityOption = getQualityOption(quality);
  const dims = getExportDims(state.aspect, quality, frame.aspectRatio);
  const rects = getSlotPixelRects(frame, dims);
  const motions = getSlotMotions(frame, dims, rects);
  const framePath = await resolveFrameVideoPath(frame);
  report(0.05);

  // ---- clips --------------------------------------------------------
  const audioCache = new Map<string, boolean>();
  const slots: PlannedSlot[] = [];
  for (let i = 0; i < slotLists.length; i++) {
    const rect = rects[i];
    const planned: PlannedClip[] = [];
    if (rect) {
      for (const clip of slotLists[i]) {
        const path = toFilePath(clip.uri);
        if (!(await RNFS.exists(path))) {
          throw new Error(`"${clip.fileName}" is missing from app storage.`);
        }
        let hasAudio = false;
        // Only the first slot carries sound (like the preview).
        if (i === 0 && clip.type === 'video') {
          if (!audioCache.has(path)) {
            audioCache.set(path, await hasAudioTrack(path));
          }
          hasAudio = audioCache.get(path) ?? false;
        }
        planned.push({
          path,
          type: clip.type,
          duration:
            clip.type === 'photo'
              ? state.picture.photoTime
              : clip.duration > 0
                ? clip.duration
                : 3,
          hasAudio,
        });
      }
    }
    slots.push({
      rect: rect ?? {x: 0, y: 0, w: 2, h: 2},
      clips: planned,
      motion: motions[i],
    });
  }
  report(0.08);

  // ---- headline images ----------------------------------------------
  stage('Writing headlines…');
  const headlineImages: PlannedHeadlineImage[] = [];
  const plans = planHeadlines(
    frame,
    state.headlines,
    state.headlineSeconds,
    duration,
    dims,
  );
  for (const plan of plans) {
    for (const item of plan.items) {
      const path = await options.renderHeadline({
        text: item.text,
        width: even(plan.rect.w),
        height: even(plan.rect.h),
        fontWeight: plan.position === 'top' ? '700' : '900',
        color: '#C40018',
      });
      headlineImages.push({
        path,
        x: plan.rect.x,
        y: plan.rect.y,
        ranges: item.ranges,
      });
    }
  }
  report(0.12);

  // ---- encode ---------------------------------------------------------
  stage(`Exporting ${qualityOption.label}…`);
  const exportId = createId('export');
  const outputPath = `${getFolderPath('exports')}/${exportId}_${quality}.mp4`;

  let lastLogs = '';
  let done = false;
  for (const encoder of getEncoders(qualityOption.bitrate)) {
    if (await RNFS.exists(outputPath)) {
      await RNFS.unlink(outputPath);
    }
    const {args} = buildFrameExportArgs({
      framePath,
      dims,
      duration,
      slots,
      transition: state.transition,
      picture: state.picture,
      headlineImages,
      outputPath,
      encoder,
    });
    const result = await runFFmpeg(args, ms =>
      report(0.12 + 0.8 * Math.min(1, ms / 1000 / duration)),
    );
    if (result.cancelled) {
      throw new ExportCancelledError();
    }
    if (result.ok) {
      done = true;
      break;
    }
    lastLogs = result.logs;
  }
  if (!done) {
    throw new Error(
      `Export failed: ${lastLogs.slice(-400).trim() || 'unknown error'}`,
    );
  }

  // ---- save -----------------------------------------------------------
  stage('Saving to gallery…');
  report(0.96);
  await CameraRoll.saveAsset(`file://${outputPath}`, {type: 'video'});
  report(1);

  return {
    filePath: `file://${outputPath}`,
    width: dims.width,
    height: dims.height,
    duration,
    quality,
  };
}
