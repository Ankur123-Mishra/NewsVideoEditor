import {Platform} from 'react-native';
import RNFS from 'react-native-fs';
import {
  FFmpegKit,
  FFprobeKit,
  ReturnCode,
} from '@wekor/ffmpeg-kit-react-native';
import {
  ensureAppFolders,
  fileExists,
  getFolderPath,
  toFilePath,
} from '../storage/fileStorage';

/** Preview never needs more than this on the long side. */
const PREVIEW_MAX_SIDE = 1280;
/** Files larger than this are treated as heavy even if probe fails. */
const HEAVY_BYTES = 40 * 1024 * 1024;

export interface PreviewAssets {
  previewUri?: string;
  previewPoster?: string;
}

let queue: Promise<void> = Promise.resolve();
let paused = false;
let runningSessionId: number | null = null;

export function setPreviewProcessingPaused(next: boolean): void {
  paused = next;
  if (next && runningSessionId != null) {
    FFmpegKit.cancel(runningSessionId).catch(() => undefined);
    runningSessionId = null;
  }
}

function previewPaths(sourcePath: string): {video: string; poster: string} {
  const base = sourcePath.split('/').pop()?.replace(/\.[^.]+$/, '') || 'clip';
  const dir = getFolderPath('videos');
  return {
    video: `${dir}/preview_${base}.mp4`,
    poster: `${dir}/preview_${base}.jpg`,
  };
}

async function probeSize(
  path: string,
): Promise<{width: number; height: number} | null> {
  try {
    const session = await FFprobeKit.getMediaInformation(path);
    const streams = session.getMediaInformation()?.getStreams() ?? [];
    const video = streams.find(s => s.getType() === 'video');
    const width = Number(video?.getWidth() ?? 0);
    const height = Number(video?.getHeight() ?? 0);
    if (width > 0 && height > 0) {
      return {width, height};
    }
  } catch {
    // Probe is best-effort; file size decides below.
  }
  return null;
}

function runFFmpeg(args: string[]): Promise<boolean> {
  return new Promise(resolve => {
    try {
      FFmpegKit.executeWithArgumentsAsync(args, async session => {
        try {
          runningSessionId = null;
          const code = await session.getReturnCode();
          resolve(ReturnCode.isSuccess(code));
        } catch {
          resolve(false);
        }
      }).then(session => {
        try {
          runningSessionId = session.getSessionId();
        } catch {
          runningSessionId = null;
        }
      }).catch(() => resolve(false));
    } catch {
      resolve(false);
    }
  });
}

async function waitIfPaused(): Promise<void> {
  while (paused) {
    await new Promise<void>(resolve => setTimeout(resolve, 200));
  }
}

async function buildPoster(src: string, dest: string): Promise<boolean> {
  if (await RNFS.exists(dest)) {
    return true;
  }
  return runFFmpeg([
    '-y',
    '-ss',
    '0.15',
    '-i',
    src,
    '-frames:v',
    '1',
    '-vf',
    `scale='min(720,iw)':-2`,
    dest,
  ]);
}

async function buildPreviewVideo(src: string, dest: string): Promise<boolean> {
  if (await RNFS.exists(dest)) {
    const stat = await RNFS.stat(dest);
    if (Number(stat.size ?? 0) > 0) {
      return true;
    }
  }
  const hardware =
    Platform.OS === 'ios' ? 'h264_videotoolbox' : 'h264_mediacodec';
  const scale = `scale='min(${PREVIEW_MAX_SIDE},iw)':-2`;
  const common = [
    '-y',
    '-i',
    src,
    '-vf',
    scale,
    '-movflags',
    '+faststart',
    '-c:a',
    'aac',
    '-b:a',
    '96k',
  ];
  const attempts = [
    [...common, '-c:v', hardware, '-b:v', '2500k', dest],
    [...common, '-c:v', 'mpeg4', '-b:v', '2500k', dest],
  ];
  for (const args of attempts) {
    if (paused) {
      return false;
    }
    const ok = await runFFmpeg(args);
    if (ok && (await RNFS.exists(dest))) {
      const stat = await RNFS.stat(dest);
      if (Number(stat.size ?? 0) > 0) {
        return true;
      }
    }
  }
  return false;
}

async function prepareOne(sourceUri: string): Promise<PreviewAssets> {
  await ensureAppFolders();
  const src = toFilePath(sourceUri);
  if (!(await RNFS.exists(src))) {
    return {};
  }
  const paths = previewPaths(src);
  const posterUri = `file://${paths.poster}`;
  const previewUri = `file://${paths.video}`;

  if (await fileExists(paths.video)) {
    const assets: PreviewAssets = {previewUri};
    if (await fileExists(paths.poster)) {
      assets.previewPoster = posterUri;
    }
    return assets;
  }

  let heavy = false;
  try {
    const stat = await RNFS.stat(src);
    heavy = Number(stat.size ?? 0) >= HEAVY_BYTES;
  } catch {
    heavy = false;
  }
  const size = await probeSize(src);
  if (size && Math.max(size.width, size.height) > PREVIEW_MAX_SIDE) {
    heavy = true;
  }
  if (!heavy) {
    if (!(await fileExists(paths.poster))) {
      await buildPoster(src, paths.poster);
    }
    return (await fileExists(paths.poster)) ? {previewPoster: posterUri} : {};
  }

  await waitIfPaused();
  if (!(await fileExists(paths.poster))) {
    await buildPoster(src, paths.poster);
  }
  await waitIfPaused();
  const ok = await buildPreviewVideo(src, paths.video);
  const assets: PreviewAssets = {};
  if (await fileExists(paths.poster)) {
    assets.previewPoster = posterUri;
  }
  if (ok) {
    assets.previewUri = previewUri;
  }
  return assets;
}

/** Serial queue so preview transcodes never pile onto the live decoders. */
export function preparePreviewAssets(sourceUri: string): Promise<PreviewAssets> {
  const run = queue.then(() => prepareOne(sourceUri));
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}
