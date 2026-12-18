import {Alert, PermissionsAndroid, Platform} from 'react-native';
import AudioStudio from 'audio-studio';
import {persistMediaFile} from '../storage/fileStorage';
import {openAppPermissionSettings} from '../permissions/mediaPermissions';

export interface PickedAudio {
  uri: string;
  name: string;
}

function extensionForAudio(name?: string | null): string {
  const fromName = name?.match(/\.([a-zA-Z0-9]+)$/)?.[1]?.toLowerCase();
  return fromName || 'm4a';
}

async function persistPicked(picked: PickedAudio): Promise<PickedAudio> {
  const uri = await persistMediaFile(
    picked.uri,
    'audio',
    extensionForAudio(picked.name),
  );
  return {uri, name: picked.name};
}

export async function requestMicrophonePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }
  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: 'Microphone access',
        message: 'News Editor needs the microphone to record your voice.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      },
    );
    if (granted === PermissionsAndroid.RESULTS.GRANTED) {
      return true;
    }
    Alert.alert(
      'Microphone needed',
      'Allow microphone access to record your voice and attach it to the video.',
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Settings', onPress: () => openAppPermissionSettings()},
      ],
    );
    return false;
  } catch {
    return false;
  }
}

export async function startVoiceRecording(): Promise<void> {
  const allowed = await requestMicrophonePermission();
  if (!allowed) {
    throw new Error('Microphone permission was not granted.');
  }
  await AudioStudio.startRecording();
}

export async function stopVoiceRecording(): Promise<PickedAudio> {
  const recorded = await AudioStudio.stopRecording();
  return persistPicked(recorded);
}

export async function pickAudioFromFiles(): Promise<PickedAudio | null> {
  try {
    const picked = await AudioStudio.pickAudioFile();
    if (!picked?.uri) {
      return null;
    }
    return persistPicked({
      uri: picked.uri,
      name: picked.name || 'Audio file',
    });
  } catch (e) {
    Alert.alert(
      'Could not add audio',
      e instanceof Error ? e.message : 'Pick an audio file and try again.',
    );
    return null;
  }
}
