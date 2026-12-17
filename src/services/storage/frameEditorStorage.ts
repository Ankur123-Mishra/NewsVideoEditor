import AsyncStorage from '@react-native-async-storage/async-storage';
import {StorageKeys} from '../../constants/storageKeys';
import type {FrameEditorState} from '../../types';

export async function saveFrameEditorState(
  state: FrameEditorState,
): Promise<void> {
  await AsyncStorage.setItem(StorageKeys.frameEditor, JSON.stringify(state));
}

export async function loadFrameEditorState(): Promise<FrameEditorState | null> {
  const raw = await AsyncStorage.getItem(StorageKeys.frameEditor);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as FrameEditorState;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }
    return {
      ...parsed,
      clipsBySlot:
        parsed.clipsBySlot && typeof parsed.clipsBySlot === 'object'
          ? parsed.clipsBySlot
          : {},
    };
  } catch {
    return null;
  }
}

export async function clearFrameEditorState(): Promise<void> {
  await AsyncStorage.removeItem(StorageKeys.frameEditor);
}
