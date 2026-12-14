import {Alert} from 'react-native';
import {
  launchCamera,
  launchImageLibrary,
  type Asset,
  type ImageLibraryOptions,
} from 'react-native-image-picker';
import {
  requestCameraPermission,
  requestMediaLibraryPermission,
} from '../permissions/mediaPermissions';
import {persistMediaFile} from '../storage/fileStorage';
import type {FrameClip, VideoAsset} from '../../types';
import {createId} from '../../utils/id';

async function openLibrary(options: ImageLibraryOptions): Promise<Asset | null> {
  const allowed = await requestMediaLibraryPermission();
  if (!allowed) {
    Alert.alert(
      'Permission needed',
      'Please allow media library access to import videos and logos.',
    );
    return null;
  }

  const result = await launchImageLibrary(options);
  if (result.didCancel) {
    return null;
  }
  if (result.errorCode) {
    Alert.alert('Picker error', result.errorMessage ?? result.errorCode);
    return null;
  }
  return result.assets?.[0] ?? null;
}

export async function pickVideoFromGallery(): Promise<VideoAsset | null> {
  const asset = await openLibrary({
    mediaType: 'video',
    selectionLimit: 1,
    includeExtra: true,
  });

  if (!asset?.uri) {
    return null;
  }

  const localPath = await persistMediaFile(asset.uri, 'videos', 'mp4');
  const rawDuration = asset.duration ?? 0;
  // Some Android pickers report ms; normalize to seconds.
  const duration = rawDuration > 1000 ? rawDuration / 1000 : rawDuration;
  return {
    uri: localPath,
    localPath,
    duration,
    width: asset.width ?? 1280,
    height: asset.height ?? 720,
    fileName: asset.fileName ?? 'imported-video.mp4',
  };
}

export async function pickLogoFromGallery(): Promise<{
  uri: string;
  localPath: string;
} | null> {
  const asset = await openLibrary({
    mediaType: 'photo',
    selectionLimit: 1,
  });

  if (!asset?.uri) {
    return null;
  }

  const localPath = await persistMediaFile(asset.uri, 'logos', 'png');
  return {uri: localPath, localPath};
}

async function assetToFrameClip(asset: Asset): Promise<FrameClip | null> {
  if (!asset.uri) {
    return null;
  }
  const isVideo = asset.type?.startsWith('video') ?? false;
  const nameExt = asset.fileName?.match(/\.([a-zA-Z0-9]+)$/)?.[1]?.toLowerCase();
  const ext = nameExt ?? (isVideo ? 'mp4' : 'jpg');
  const localPath = await persistMediaFile(asset.uri, 'videos', ext);
  const rawDuration = asset.duration ?? 0;
  // Some Android pickers report ms; normalize to seconds.
  const duration = rawDuration > 1000 ? rawDuration / 1000 : rawDuration;
  return {
    id: createId('clip'),
    uri: localPath,
    type: isVideo ? 'video' : 'photo',
    duration: isVideo ? duration : 0,
    fileName: asset.fileName ?? (isVideo ? 'video.mp4' : 'photo.jpg'),
  };
}

/** Pick any number of videos and photos for a frame slot. */
export async function pickClipsFromGallery(): Promise<FrameClip[]> {
  const allowed = await requestMediaLibraryPermission();
  if (!allowed) {
    Alert.alert(
      'Permission needed',
      'Please allow media library access to add videos and photos.',
    );
    return [];
  }
  const result = await launchImageLibrary({
    mediaType: 'mixed',
    selectionLimit: 0,
    includeExtra: true,
  });
  if (result.didCancel) {
    return [];
  }
  if (result.errorCode) {
    Alert.alert('Picker error', result.errorMessage ?? result.errorCode);
    return [];
  }
  const clips: FrameClip[] = [];
  for (const asset of result.assets ?? []) {
    const clip = await assetToFrameClip(asset);
    if (clip) {
      clips.push(clip);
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
  const result = await launchCamera({
    mediaType: 'video',
    saveToPhotos: false,
    includeExtra: true,
  });
  if (result.didCancel) {
    return [];
  }
  if (result.errorCode) {
    Alert.alert('Camera error', result.errorMessage ?? result.errorCode);
    return [];
  }
  const asset = result.assets?.[0];
  const clip = asset ? await assetToFrameClip(asset) : null;
  return clip ? [clip] : [];
}
