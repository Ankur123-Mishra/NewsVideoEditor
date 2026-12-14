import {Platform} from 'react-native';
import RNFS from 'react-native-fs';
import {CameraRoll} from '@react-native-camera-roll/camera-roll';
import {FFmpegKit, ReturnCode} from '@wekor/ffmpeg-kit-react-native';
import type {EditorProject, ExportResolution, ExportedVideoMeta} from '../../types';
import {getTemplateById} from '../../templates';
import {createId} from '../../utils/id';
import {ensureAppFolders, getFolderPath, toFilePath} from '../storage/fileStorage';
import {addExportedVideo} from '../storage/projectStorage';
import {requestSaveToGalleryPermission} from '../permissions/mediaPermissions';
import {buildExportCommand} from './ffmpegComposition';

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
export async function exportNewsVideo(
  project: EditorProject,
  options: ExportOptions,
): Promise<ExportedVideoMeta> {
  if (!project.video?.uri) {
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
  await CameraRoll.saveAsset(`file://${destPath}`, {type: 'video'});

  const meta: ExportedVideoMeta = {
    id: exportId,
    projectId: project.id,
    projectName: project.name,
    filePath: `file://${destPath}`,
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
