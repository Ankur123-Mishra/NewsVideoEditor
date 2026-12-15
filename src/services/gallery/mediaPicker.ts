import {Alert} from 'react-native';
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

async function persistPickedItem(
  item: PickedGalleryItem,
): Promise<FrameClip | null> {
  if (!item.uri) {
    return null;
  }
  const isVideo = item.type === 'video';
  const nameExt = item.fileName.match(/\.([a-zA-Z0-9]+)$/)?.[1]?.toLowerCase();
  const ext = nameExt ?? (isVideo ? 'mp4' : 'jpg');
  const localPath = await persistMediaFile(item.uri, 'videos', ext);
  const rawDuration = item.duration ?? 0;
  // Some Android sources report ms; normalize to seconds.
  const duration = rawDuration > 1000 ? rawDuration / 1000 : rawDuration;
  return {
    id: createId('clip'),
    uri: localPath,
    type: isVideo ? 'video' : 'photo',
    duration: isVideo ? duration : 0,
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

  const localPath = await persistMediaFile(item.uri, 'videos', 'mp4');
  const rawDuration = item.duration ?? 0;
  const duration = rawDuration > 1000 ? rawDuration / 1000 : rawDuration;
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
    const clip = await persistPickedItem(item);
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
  if (!asset?.uri) {
    return [];
  }
  const clip = await persistPickedItem({
    uri: asset.uri,
    type: 'video',
    fileName: asset.fileName ?? 'camera-video.mp4',
    duration: asset.duration ?? 0,
    width: asset.width ?? 0,
    height: asset.height ?? 0,
  });
  return clip ? [clip] : [];
}
