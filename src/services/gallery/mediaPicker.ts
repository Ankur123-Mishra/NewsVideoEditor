import {Alert, Platform} from 'react-native';
import {launchCamera} from 'react-native-image-picker';
import {
  requestCameraPermission,
  requestMediaLibraryPermission,
} from '../permissions/mediaPermissions';
import {persistMediaFile} from '../storage/fileStorage';
import type {FrameClip, VideoAsset} from '../../types';
import {createId} from '../../utils/id';
import {
  openGalleryPicker,
  type PickedGalleryItem,
} from './galleryPickerController';

function normalizeDurationSeconds(raw: number | undefined | null): number {
  if (raw == null || !Number.isFinite(raw) || raw <= 0) {
    return 0;
  }
  // Some Android sources report ms; normalize to seconds.
  return raw > 1000 ? raw / 1000 : raw;
}

function extensionForVideo(uri: string, fileName?: string, mime?: string): string {
  const fromName = fileName?.match(/\.([a-zA-Z0-9]+)$/)?.[1]?.toLowerCase();
  if (fromName) {
    return fromName;
  }
  const fromUri = uri.split('?')[0].match(/\.([a-zA-Z0-9]+)$/)?.[1]?.toLowerCase();
  if (fromUri) {
    return fromUri;
  }
  if (mime?.includes('quicktime') || mime?.includes('mov')) {
    return 'mov';
  }
  return 'mp4';
}

async function persistPickedItem(
  item: PickedGalleryItem,
): Promise<FrameClip | null> {
  if (!item?.uri) {
    return null;
  }
  const isVideo = item.type === 'video';
  const ext = isVideo
    ? extensionForVideo(item.uri, item.fileName)
    : item.fileName.match(/\.([a-zA-Z0-9]+)$/)?.[1]?.toLowerCase() ?? 'jpg';
  const localPath = await persistMediaFile(item.uri, 'videos', ext);
  const duration = isVideo ? normalizeDurationSeconds(item.duration) : 0;
  return {
    id: createId('clip'),
    uri: localPath,
    type: isVideo ? 'video' : 'photo',
    duration,
    fileName: item.fileName || (isVideo ? 'video.mp4' : 'photo.jpg'),
  };
}

export async function pickVideoFromGallery(): Promise<VideoAsset | null> {
  const allowed = await requestMediaLibraryPermission('video');
  if (!allowed) {
    Alert.alert(
      'Permission needed',
      'Please allow media library access to import videos.',
    );
    return null;
  }

  const picked = await openGalleryPicker({
    mediaType: 'video',
    selectionLimit: 1,
    title: 'Select video',
  });
  const item = picked?.[0];
  if (!item?.uri) {
    return null;
  }

  const localPath = await persistMediaFile(
    item.uri,
    'videos',
    extensionForVideo(item.uri, item.fileName),
  );
  const duration = normalizeDurationSeconds(item.duration);
  return {
    uri: localPath,
    localPath,
    duration,
    width: item.width || 1280,
    height: item.height || 720,
    fileName: item.fileName || 'imported-video.mp4',
  };
}

export async function pickLogoFromGallery(): Promise<{
  uri: string;
  localPath: string;
} | null> {
  const allowed = await requestMediaLibraryPermission('photo');
  if (!allowed) {
    Alert.alert(
      'Permission needed',
      'Please allow media library access to import logos.',
    );
    return null;
  }

  const picked = await openGalleryPicker({
    mediaType: 'photo',
    selectionLimit: 1,
    title: 'Select logo',
  });
  const item = picked?.[0];
  if (!item?.uri) {
    return null;
  }

  const localPath = await persistMediaFile(item.uri, 'logos', 'png');
  return {uri: localPath, localPath};
}

/** Pick any number of videos and photos for a frame slot. */
export async function pickClipsFromGallery(): Promise<FrameClip[]> {
  const allowed = await requestMediaLibraryPermission('mixed');
  if (!allowed) {
    Alert.alert(
      'Permission needed',
      'Please allow media library access to add videos and photos.',
    );
    return [];
  }

  const picked = await openGalleryPicker({
    mediaType: 'mixed',
    selectionLimit: 0,
    title: 'Select videos & photos',
  });
  if (!picked?.length) {
    return [];
  }

  const clips: FrameClip[] = [];
  for (const item of picked) {
    try {
      const clip = await persistPickedItem(item);
      if (clip) {
        clips.push(clip);
      }
    } catch {
      // Skip a single unreadable file instead of aborting the whole pick.
    }
  }
  return clips;
}

/** Record a video with the device camera. */
export async function recordClipWithCamera(): Promise<FrameClip[]> {
  const allowed = await requestCameraPermission();
  if (!allowed) {
    Alert.alert('Permission needed', 'Please allow camera access to record.');
    return [];
  }

  // Camera clips are often HEVC/MOV and heavier than downloaded gallery MP4s.
  // Convert to MP4 on iOS and keep quality moderate so preview decode is stable.
  const result = await launchCamera({
    mediaType: 'video',
    saveToPhotos: false,
    includeExtra: true,
    formatAsMp4: true,
    videoQuality: Platform.OS === 'ios' ? 'medium' : 'low',
    durationLimit: 120,
    presentationStyle: 'fullScreen',
  });
  if (result.didCancel) {
    return [];
  }
  if (result.errorCode) {
    Alert.alert('Camera error', result.errorMessage ?? result.errorCode);
    return [];
  }
  const asset = result.assets?.[0];
  const sourceUri = asset?.uri || asset?.originalPath;
  if (!sourceUri) {
    Alert.alert('Camera error', 'No video was returned from the camera.');
    return [];
  }

  // Give the camera app a moment to finish flushing the file to disk.
  await new Promise<void>(resolve => setTimeout(resolve, 250));

  const fileName = asset.fileName ?? `camera-video.${extensionForVideo(sourceUri, asset.fileName, asset.type)}`;
  const ext = extensionForVideo(sourceUri, fileName, asset.type);
  try {
    const localPath = await persistMediaFile(sourceUri, 'videos', ext);
    const clip: FrameClip = {
      id: createId('clip'),
      uri: localPath,
      type: 'video',
      duration: normalizeDurationSeconds(asset.duration),
      fileName,
    };
    return [clip];
  } catch (e) {
    // Android sometimes returns a content URI that needs the file path instead.
    if (asset.originalPath && asset.originalPath !== sourceUri) {
      try {
        const localPath = await persistMediaFile(
          asset.originalPath,
          'videos',
          ext,
        );
        return [
          {
            id: createId('clip'),
            uri: localPath,
            type: 'video',
            duration: normalizeDurationSeconds(asset.duration),
            fileName,
          },
        ];
      } catch {
        // fall through
      }
    }
    Alert.alert(
      'Could not save recording',
      e instanceof Error ? e.message : 'Failed to copy the camera video.',
    );
    return [];
  }
}
