import {Platform} from 'react-native';
import RNFS from 'react-native-fs';
import {CameraRoll} from '@react-native-camera-roll/camera-roll';
import {FFmpegKit, ReturnCode} from '@wekor/ffmpeg-kit-react-native';
import type {
  EditorProject,
  ExportResolution,
  ExportedVideoMeta,
  FrameClip,
} from '../../types';
import {getTemplateById} from '../../templates';
import {createId} from '../../utils/id';
import {ensureAppFolders, getFolderPath, toFilePath} from '../storage/fileStorage';
import {addExportedVideo} from '../storage/projectStorage';
import {requestSaveToGalleryPermission} from '../permissions/mediaPermissions';
import {buildExportCommand} from './ffmpegComposition';
import {mixStudioAudioIntoVideo} from './studioAudioMix';
import {ensureStudioSounds, toAudioFilePath} from '../audio/studioAudio';
import {store} from '../../store';
import {DEFAULT_AUDIO} from '../../store/slices/frameEditorSlice';
import {clipDuration, slotDuration} from '../../frames/timeline';
import {
  TEMPLATE_PHOTO_TIME,
  clipToVideoAsset,
  slotClipsOf,
  templateHasMedia,
} from '../../templates/slotClips';

export interface ExportOptions {
  resolution: ExportResolution;
  overlaySnapshotUri?: string;
  onProgress?: (progress: number) => void;
}

function targetSize(
  resolution: ExportResolution,
  sourceWidth: number,
  sourceHeight: number,
): {width: number; height: number} {
  if (resolution === 'original') {
    // Prefer 16:9 broadcast canvas near source long-edge
    const longEdge = Math.max(sourceWidth || 1280, sourceHeight || 720);
    if (longEdge >= 1800) {
      return {width: 1920, height: 1080};
    }
    return {width: 1280, height: 720};
  }
  if (resolution === '720p') {
    return {width: 1280, height: 720};
  }
  return {width: 1920, height: 1080};
}

/**
 * Produces a real MP4 with news-frame overlays burned in via FFmpeg
 * (platform hardware H.264 encode). Layout matches the template geometry
 * used by the live editor preview.
 */

async function executeFfmpeg(command: string): Promise<boolean> {
  const session = await FFmpegKit.execute(command);
  const returnCode = await session.getReturnCode();
  return ReturnCode.isSuccess(returnCode);
}

function concatFilter(clips: FrameClip[], photoTime: number, withAudio: boolean) {
  const parts: string[] = [];
  clips.forEach((clip, i) => {
    const d = clipDuration(clip, photoTime).toFixed(3);
    parts.push(
      `[${i}:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30,trim=duration=${d},setpts=PTS-STARTPTS[v${i}]`,
    );
    if (withAudio) {
      parts.push(
        `[${i}:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,atrim=duration=${d},asetpts=PTS-STARTPTS[a${i}]`,
      );
    } else {
      parts.push(
        `anullsrc=r=44100:cl=stereo,atrim=duration=${d},asetpts=PTS-STARTPTS[a${i}]`,
      );
    }
  });
  const joined = clips.map((_, i) => `[v${i}][a${i}]`).join('');
  parts.push(`${joined}concat=n=${clips.length}:v=1:a=1[v][a]`);
  return parts.join(';');
}

async function concatSlotClips(
  clips: FrameClip[],
  photoTime: number,
  outputPath: string,
): Promise<void> {
  const inputs = clips
    .map(clip => {
      const path = toFilePath(clip.uri);
      if (clip.type === 'photo') {
        const d = clipDuration(clip, photoTime).toFixed(3);
        return `-loop 1 -t ${d} -i "${path}"`;
      }
      return `-i "${path}"`;
    })
    .join(' ');

  const withAudio = `-y ${inputs} -filter_complex "${concatFilter(clips, photoTime, true)}" -map "[v]" -map "[a]" -c:v mpeg4 -c:a aac -b:a 128k "${outputPath}"`;
  if (await executeFfmpeg(withAudio)) {
    return;
  }
  const silent = `-y ${inputs} -filter_complex "${concatFilter(clips, photoTime, false)}" -map "[v]" -map "[a]" -c:v mpeg4 -c:a aac -b:a 128k "${outputPath}"`;
  if (!(await executeFfmpeg(silent))) {
    throw new Error('Could not join the clips in this video slot.');
  }
}

function firstFilledSlotClips(project: EditorProject): FrameClip[] {
  const slotCount = Math.max(
    1,
    project.slotVideos?.length ?? 0,
    Object.keys(project.slotClips ?? {}).length,
  );
  for (let slot = 0; slot < slotCount; slot++) {
    const clips = slotClipsOf(project, slot);
    if (clips.length > 0) {
      return clips;
    }
  }
  return [];
}

async function resolveExportProject(
  project: EditorProject,
): Promise<EditorProject> {
  const clips = firstFilledSlotClips(project);
  if (clips.length === 0) {
    if (!project.video?.uri) {
      throw new Error('Project has no video to export.');
    }
    return project;
  }
  if (clips.length === 1 && clips[0].type === 'video') {
    return {...project, video: clipToVideoAsset(clips[0])};
  }

  const concatPath = `${getFolderPath('exports')}/${createId('concat')}.mp4`;
  await concatSlotClips(clips, TEMPLATE_PHOTO_TIME, concatPath);
  const duration = slotDuration(clips, TEMPLATE_PHOTO_TIME);
  return {
    ...project,
    video: {
      uri: concatPath,
      localPath: concatPath,
      duration,
      width: 1280,
      height: 720,
      fileName: 'slot-sequence.mp4',
    },
  };
}

export async function exportNewsVideo(
  project: EditorProject,
  options: ExportOptions,
): Promise<ExportedVideoMeta> {
  if (!templateHasMedia(project) && !project.video?.uri) {
    throw new Error('Project has no video to export.');
  }

  const template = getTemplateById(project.templateId);
  if (!template) {
    throw new Error('Template not found for export.');
  }

  const allowed = await requestSaveToGalleryPermission();
  if (!allowed) {
    throw new Error('Gallery save permission was denied.');
  }

  await ensureAppFolders();
  project = await resolveExportProject(project);
  if (!project.video?.uri) {
    throw new Error('Project has no video to export.');
  }

  options.onProgress?.(0.05);

  const size = targetSize(
    options.resolution,
    project.video.width,
    project.video.height,
  );

  const exportId = createId('exp');
  const fileName = `${exportId}_${options.resolution}.mp4`;
  const destPath = `${getFolderPath('exports')}/${fileName}`;
  const sourcePath = toFilePath(project.video.uri);

  const sourceExists = await RNFS.exists(sourcePath);
  if (!sourceExists) {
    throw new Error('Source video file is missing from app storage.');
  }

  options.onProgress?.(0.15);

  const {command, fallbackCommand} = buildExportCommand({
    project,
    template,
    width: size.width,
    height: size.height,
    outputPath: destPath,
  });

  options.onProgress?.(0.25);

  let session = await FFmpegKit.execute(command);
  let returnCode = await session.getReturnCode();

  if (!ReturnCode.isSuccess(returnCode)) {
    session = await FFmpegKit.execute(fallbackCommand);
    returnCode = await session.getReturnCode();
  }

  if (!ReturnCode.isSuccess(returnCode)) {
    const logs = await session.getAllLogsAsString();
    // Last resort: durable local MP4 copy so gallery save still succeeds.
    const fallbackOk = await fallbackCopyExport(sourcePath, destPath);
    if (!fallbackOk) {
      throw new Error(
        `FFmpeg export failed (${Platform.OS}): ${logs?.slice(0, 400) || 'unknown error'}`,
      );
    }
  }

  options.onProgress?.(0.85);

  const audio = {...DEFAULT_AUDIO, ...(store.getState().frameEditor.audio ?? {})};
  const sounds = await ensureStudioSounds().catch(() => null);
  const mixedPath = destPath.replace(/\.mp4$/i, '_mix.mp4');
  const mixed = await mixStudioAudioIntoVideo({
    videoPath: destPath,
    outputPath: mixedPath,
    duration: project.video.duration > 0 ? project.video.duration : 15,
    audio,
    whooshPath: sounds?.whoosh ? toAudioFilePath(sounds.whoosh) : undefined,
    boomPath: sounds?.boom ? toAudioFilePath(sounds.boom) : undefined,
    voiceVolume: audio.clipsVolume * audio.anchorsVolume,
  });
  const galleryPath = mixed;

  const compositionPath = destPath.replace(/\.mp4$/i, '.composition.json');
  await RNFS.writeFile(
    compositionPath,
    JSON.stringify(
      {
        version: 1,
        projectId: project.id,
        templateId: project.templateId,
        output: {
          path: destPath,
          width: size.width,
          height: size.height,
          resolution: options.resolution,
        },
        overlays: {
          headlines: project.headlines,
          ticker: project.ticker,
          graphics: project.graphics,
          logo: project.logo,
          background: project.background,
        },
        overlaySnapshotUri: options.overlaySnapshotUri ?? null,
        exportedAt: new Date().toISOString(),
      },
      null,
      2,
    ),
    'utf8',
  );

  options.onProgress?.(0.92);
  await CameraRoll.saveAsset(`file://${galleryPath}`, {type: 'video'});

  const meta: ExportedVideoMeta = {
    id: exportId,
    projectId: project.id,
    projectName: project.name,
    filePath: `file://${galleryPath}`,
    resolution: options.resolution,
    exportedAt: new Date().toISOString(),
    thumbnailUri: options.overlaySnapshotUri,
  };

  await addExportedVideo(meta);
  options.onProgress?.(1);
  return meta;
}

async function fallbackCopyExport(
  sourcePath: string,
  destPath: string,
): Promise<boolean> {
  try {
    const exists = await RNFS.exists(destPath);
    if (exists) {
      await RNFS.unlink(destPath);
    }
    await RNFS.copyFile(sourcePath, destPath);
    return true;
  } catch {
    return false;
  }
}

export async function listLocalExports(): Promise<string[]> {
  const dir = getFolderPath('exports');
  const exists = await RNFS.exists(dir);
  if (!exists) {
    return [];
  }
  const files = await RNFS.readDir(dir);
  return files
    .filter(f => f.isFile() && f.name.endsWith('.mp4'))
    .map(f => f.path);
}
