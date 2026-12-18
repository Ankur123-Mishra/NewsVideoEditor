import RNFS from 'react-native-fs';
import {FFmpegKit, FFprobeKit, ReturnCode} from '@wekor/ffmpeg-kit-react-native';
import type {StudioAudioSettings} from '../../types';
import {toFilePath} from '../storage/fileStorage';

async function hasAudioTrack(path: string): Promise<boolean> {
  try {
    const session = await FFprobeKit.getMediaInformation(path);
    const info = session.getMediaInformation();
    return info?.getStreams().some(s => s.getType() === 'audio') ?? false;
  } catch {
    return false;
  }
}

async function runFFmpeg(args: string[]): Promise<boolean> {
  try {
    const session = await FFmpegKit.executeWithArguments(args);
    const code = await session.getReturnCode();
    return ReturnCode.isSuccess(code);
  } catch {
    return false;
  }
}

export function studioVoiceVolume(audio: StudioAudioSettings): number {
  return Math.max(0, audio.clipsVolume * audio.anchorsVolume);
}

/**
 * Mixes clip / voice volume, background music, and GFX cues into an exported MP4.
 * Returns the mixed file path, or the original path if mixing is unnecessary or fails.
 */
export async function mixStudioAudioIntoVideo(options: {
  videoPath: string;
  outputPath: string;
  duration: number;
  audio: StudioAudioSettings;
  whooshPath?: string;
  boomPath?: string;
  voiceVolume?: number;
}): Promise<string> {
  const {audio, duration} = options;
  const videoPath = toFilePath(options.videoPath);
  const musicPath = audio.musicUri ? toFilePath(audio.musicUri) : '';
  const musicReady = !!musicPath && (await RNFS.exists(musicPath));
  const attachedPath = audio.attachedUri ? toFilePath(audio.attachedUri) : '';
  const attachedReady = !!attachedPath && (await RNFS.exists(attachedPath));
  const whooshReady =
    audio.gfxEnabled &&
    !!options.whooshPath &&
    (await RNFS.exists(toFilePath(options.whooshPath)));
  const boomReady =
    audio.gfxEnabled &&
    !!options.boomPath &&
    (await RNFS.exists(toFilePath(options.boomPath)));
  const voiceVol = options.voiceVolume ?? studioVoiceVolume(audio);
  const needsMix =
    musicReady ||
    attachedReady ||
    whooshReady ||
    boomReady ||
    Math.abs(voiceVol - 1) > 0.01;

  if (!needsMix) {
    return videoPath;
  }

  const sourceHasAudio = await hasAudioTrack(videoPath);
  const args: string[] = ['-y', '-i', videoPath];
  const filters: string[] = [];
  const mixLabels: string[] = [];
  let nextInput = 1;
  const D = duration.toFixed(3);

  if (sourceHasAudio) {
    filters.push(
      `[0:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${voiceVol.toFixed(2)},atrim=duration=${D},asetpts=PTS-STARTPTS[voice]`,
    );
  } else {
    filters.push(
      `anullsrc=r=44100:cl=stereo,atrim=duration=${D},asetpts=PTS-STARTPTS[voice]`,
    );
  }
  mixLabels.push('voice');

  if (musicReady && audio.musicVolume > 0) {
    args.push('-stream_loop', '-1', '-i', musicPath);
    const idx = nextInput++;
    filters.push(
      `[${idx}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${audio.musicVolume.toFixed(2)},atrim=duration=${D},asetpts=PTS-STARTPTS[music]`,
    );
    mixLabels.push('music');
  }

  const attachedVolume = audio.attachedVolume ?? 1;
  if (attachedReady && attachedVolume > 0) {
    if (audio.attachedSource === 'file') {
      args.push('-stream_loop', '-1', '-i', attachedPath);
    } else {
      args.push('-i', attachedPath);
    }
    const idx = nextInput++;
    filters.push(
      `[${idx}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${attachedVolume.toFixed(2)},apad=whole_dur=${D},atrim=duration=${D},asetpts=PTS-STARTPTS[attached]`,
    );
    mixLabels.push('attached');
  }

  if (boomReady && audio.gfxVolume > 0) {
    args.push('-i', toFilePath(options.boomPath!));
    const idx = nextInput++;
    filters.push(
      `[${idx}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${audio.gfxVolume.toFixed(2)},apad=whole_dur=${D},atrim=duration=${D},asetpts=PTS-STARTPTS[boom]`,
    );
    mixLabels.push('boom');
  }

  if (whooshReady && audio.gfxVolume > 0) {
    args.push('-i', toFilePath(options.whooshPath!));
    const idx = nextInput++;
    const delayMs = Math.max(0, Math.round(Math.min(duration, 1.2) * 1000));
    filters.push(
      `[${idx}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${audio.gfxVolume.toFixed(2)},adelay=${delayMs}|${delayMs},apad=whole_dur=${D},atrim=duration=${D},asetpts=PTS-STARTPTS[whoosh]`,
    );
    mixLabels.push('whoosh');
  }

  if (mixLabels.length === 1) {
    filters.push(`[${mixLabels[0]}]atrim=duration=${D}[aout]`);
  } else {
    filters.push(
      `${mixLabels.map(l => `[${l}]`).join('')}amix=inputs=${mixLabels.length}:duration=first:dropout_transition=0:normalize=0,atrim=duration=${D}[aout]`,
    );
  }

  if (await RNFS.exists(options.outputPath)) {
    await RNFS.unlink(options.outputPath);
  }

  args.push(
    '-filter_complex',
    filters.join(';'),
    '-map',
    '0:v',
    '-map',
    '[aout]',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-t',
    D,
    '-movflags',
    '+faststart',
    options.outputPath,
  );

  const ok = await runFFmpeg(args);
  if (!ok || !(await RNFS.exists(options.outputPath))) {
    return videoPath;
  }
  return options.outputPath;
}
