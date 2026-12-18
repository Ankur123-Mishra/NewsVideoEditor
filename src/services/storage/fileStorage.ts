import {Platform} from 'react-native';
import RNFS from 'react-native-fs';
import {AppPaths} from '../../constants/storageKeys';
import {createId} from '../../utils/id';

const root = Platform.OS === 'ios' ? RNFS.DocumentDirectoryPath : RNFS.DocumentDirectoryPath;

function join(...parts: string[]): string {
  return parts
    .join('/')
    .replace(/\/+/g, '/')
    .replace(/\/$/, '');
}

export async function ensureAppFolders(): Promise<void> {
  const folders = [
    AppPaths.projects,
    AppPaths.videos,
    AppPaths.logos,
    AppPaths.exports,
    AppPaths.thumbnails,
    AppPaths.overlays,
    AppPaths.audio,
  ];
  for (const folder of folders) {
    const path = join(root, folder);
    const exists = await RNFS.exists(path);
    if (!exists) {
      await RNFS.mkdir(path);
    }
  }
}

export function getFolderPath(
  folder: keyof typeof AppPaths,
): string {
  return join(root, AppPaths[folder]);
}

function extensionFromUri(uri: string, fallback: string): string {
  const clean = uri.split('?')[0];
  const match = clean.match(/\.([a-zA-Z0-9]+)$/);
  return match ? match[1].toLowerCase() : fallback;
}

export async function persistMediaFile(
  sourceUri: string,
  kind: 'videos' | 'logos' | 'exports' | 'thumbnails' | 'overlays' | 'audio',
  preferredExt?: string,
): Promise<string> {
  await ensureAppFolders();
  const fallback = kind === 'logos' ? 'png' : kind === 'audio' ? 'mp3' : 'mp4';
  const ext = preferredExt ?? extensionFromUri(sourceUri, fallback);
  const fileName = `${createId(kind)}.${ext}`;
  const dest = join(getFolderPath(kind), fileName);

  const normalizedSource = sourceUri.startsWith('file://')
    ? sourceUri.replace('file://', '')
    : sourceUri;

  // content:// and ph:// need copy via RNFS / platform APIs
  if (
    sourceUri.startsWith('content://') ||
    sourceUri.startsWith('ph://') ||
    sourceUri.startsWith('assets-library://')
  ) {
    await RNFS.copyFile(sourceUri, dest);
  } else {
    const exists = await RNFS.exists(normalizedSource);
    if (!exists) {
      // Some pickers return file:// that still need copyFile with scheme
      await RNFS.copyFile(sourceUri, dest);
    } else {
      await RNFS.copyFile(normalizedSource, dest);
    }
  }

  const destExists = await RNFS.exists(dest);
  if (!destExists) {
    throw new Error('Failed to save media into app storage.');
  }
  // Camera recordings can return before the file is fully flushed; empty
  // files crash the native video decoder when preview starts.
  try {
    const stat = await RNFS.stat(dest);
    const size = Number(stat.size ?? 0);
    if (!(size > 0)) {
      throw new Error('Recorded file is empty. Please try recording again.');
    }
  } catch (e) {
    if (e instanceof Error && e.message.includes('empty')) {
      throw e;
    }
    // Some platforms omit size; existence check above is enough then.
  }

  return `file://${dest}`;
}

export async function fileExists(uriOrPath: string): Promise<boolean> {
  const path = uriOrPath.replace('file://', '');
  return RNFS.exists(path);
}

export async function deleteLocalFile(uriOrPath: string): Promise<void> {
  const path = uriOrPath.replace('file://', '');
  const exists = await RNFS.exists(path);
  if (exists) {
    await RNFS.unlink(path);
  }
}

export function toFilePath(uri: string): string {
  return uri.startsWith('file://') ? uri.replace('file://', '') : uri;
}
