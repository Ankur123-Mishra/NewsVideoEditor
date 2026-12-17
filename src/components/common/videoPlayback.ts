import type {BufferConfig} from 'react-native-video';

/**
 * Shared ExoPlayer / AVPlayer limits so several clips can play at once
 * without filling the Java heap (default buffers are ~50s per player).
 */
export const SAFE_BUFFER_CONFIG: BufferConfig = {
  minBufferMs: 1500,
  maxBufferMs: 4000,
  bufferForPlaybackMs: 400,
  bufferForPlaybackAfterRebufferMs: 800,
  backBufferDurationMs: 0,
  cacheSizeMB: 0,
};

export const SAFE_VIDEO_PROPS = {
  bufferConfig: SAFE_BUFFER_CONFIG,
  disableFocus: true,
  useTextureView: true,
  playInBackground: false,
  playWhenInactive: false,
  preventsDisplaySleepDuringVideoPlayback: false,
  preferredForwardBufferDuration: 2,
  automaticallyWaitsToMinimizeStalling: false,
  ignoreSilentSwitch: 'ignore' as const,
  mixWithOthers: 'mix' as const,
  // Opaque shutter: a transparent shutter lets the green frame show through
  // whenever ExoPlayer rebuilds its surface (seek / clip change / 4K hitch).
  shutterColor: '#000000',
  hideShutterView: false,
};
