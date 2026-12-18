import {Alert} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import AudioStudio from 'audio-studio';
import {pickAudioFromFiles} from './audioStudio';
import {persistMediaFile} from '../storage/fileStorage';

function extensionForAudio(name?: string | null, mime?: string | null): string {
  const fromName = name?.match(/\.([a-zA-Z0-9]+)$/)?.[1]?.toLowerCase();
  if (fromName) {
    return fromName;
  }
  if (mime?.includes('wav')) {
    return 'wav';
  }
  if (mime?.includes('aac')) {
    return 'aac';
  }
  if (mime?.includes('mp4') || mime?.includes('m4a')) {
    return 'm4a';
  }
  return 'mp3';
}

/**
 * Import a music file. The photo/video library picker cannot list audio on
 * every device, so this also accepts a video whose soundtrack can play as music.
 * Built-in news beds stay available from the News music sheet.
 */
export async function pickMusicFromFiles(): Promise<{
  uri: string;
  name: string;
} | null> {
  if (AudioStudio.isAvailable()) {
    return pickAudioFromFiles();
  }

  const result = await launchImageLibrary({
    mediaType: 'video',
    selectionLimit: 1,
    includeExtra: true,
  });
  if (result.didCancel) {
    return null;
  }
  if (result.errorCode) {
    Alert.alert('Could not add music', result.errorMessage ?? result.errorCode);
    return null;
  }
  const asset = result.assets?.[0];
  const source = asset?.uri || asset?.originalPath;
  if (!source) {
    return null;
  }
  try {
    const fileName = asset.fileName || 'imported-music.mp4';
    const uri = await persistMediaFile(
      source,
      'audio',
      extensionForAudio(fileName, asset.type),
    );
    return {uri, name: fileName};
  } catch (e) {
    Alert.alert(
      'Could not add music',
      e instanceof Error ? e.message : 'Pick a file and try again.',
    );
    return null;
  }
}
