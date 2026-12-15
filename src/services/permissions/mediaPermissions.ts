import {Linking, PermissionsAndroid, Platform} from 'react-native';

export type MediaAccessKind = 'video' | 'photo' | 'mixed';

function androidMediaPermissions(kind: MediaAccessKind): string[] {
  if (Platform.OS !== 'android' || Platform.Version < 33) {
    return [PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE];
  }

  const perms: string[] = [];
  if (kind === 'video' || kind === 'mixed') {
    perms.push(PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO);
  }
  if (kind === 'photo' || kind === 'mixed') {
    perms.push(PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES);
  }
  // Android 14+: lets the OS offer "Select photos" / re-select flows.
  if (Platform.Version >= 34) {
    perms.push(PermissionsAndroid.PERMISSIONS.READ_MEDIA_VISUAL_USER_SELECTED);
  }
  return perms;
}

function isGranted(result: string): boolean {
  return (
    result === PermissionsAndroid.RESULTS.GRANTED ||
    // Some OEMs return this for limited / selected media access.
    result === 'limited'
  );
}

/**
 * Request library access for listing media in our custom gallery.
 * Photo Picker is NOT used — we need MediaStore / CameraRoll access so every
 * video and image on the device can appear (WhatsApp, Downloads, etc.).
 */
export async function requestMediaLibraryPermission(
  kind: MediaAccessKind = 'mixed',
): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }

  try {
    const permissions = androidMediaPermissions(kind);
    const results = await PermissionsAndroid.requestMultiple(
      permissions as never[],
    );

    if (Platform.Version >= 33) {
      const needVideo = kind === 'video' || kind === 'mixed';
      const needImages = kind === 'photo' || kind === 'mixed';
      const videoOk =
        !needVideo ||
        isGranted(results[PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO]);
      const imagesOk =
        !needImages ||
        isGranted(results[PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES]);
      const limitedOk =
        Platform.Version >= 34 &&
        isGranted(
          results[PermissionsAndroid.PERMISSIONS.READ_MEDIA_VISUAL_USER_SELECTED],
        );

      // Full access or at least limited/"selected" access is enough to open the gallery.
      return (videoOk && imagesOk) || limitedOk;
    }

    return isGranted(
      results[PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE],
    );
  } catch {
    return false;
  }
}

export async function openAppPermissionSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // ignore
  }
}

export async function requestSaveToGalleryPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }

  try {
    if (Platform.Version >= 29) {
      // Scoped storage: CameraRoll save typically does not need WRITE on API 29+
      return true;
    }
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

export async function requestCameraPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }
  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}
