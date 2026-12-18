import RNFS from 'react-native-fs';
import {FFmpegKit, ReturnCode} from '@wekor/ffmpeg-kit-react-native';
import {ensureAppFolders, getFolderPath, toFilePath} from '../storage/fileStorage';

export interface BuiltinMusicTrack {
  id: string;
  name: string;
  fileName: string;
}

export const BUILTIN_MUSIC: BuiltinMusicTrack[] = [
  {id: 'breaking', name: 'Breaking pulse', fileName: 'news_breaking.wav'},
  {id: 'bulletin', name: 'Bulletin bed', fileName: 'news_bulletin.wav'},
  {id: 'urgent', name: 'Urgent ticker', fileName: 'news_urgent.wav'},
];

export interface StudioSoundFiles {
  tracks: Record<string, string>;
  whoosh: string;
  boom: string;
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

async function writeIfMissing(
  dest: string,
  args: string[],
): Promise<boolean> {
  if (await RNFS.exists(dest)) {
    const stat = await RNFS.stat(dest);
    if (Number(stat.size) > 0) {
      return true;
    }
    await RNFS.unlink(dest).catch(() => undefined);
  }
  const ok = await runFFmpeg(['-y', ...args, dest]);
  return ok && (await RNFS.exists(dest));
}

function audioPath(fileName: string): string {
  return `${getFolderPath('audio')}/${fileName}`;
}

export function fileUri(path: string): string {
  return path.startsWith('file://') ? path : `file://${path}`;
}

/** Build free-to-use news beds and GFX cues with FFmpeg. */
export async function ensureStudioSounds(): Promise<StudioSoundFiles> {
  await ensureAppFolders();

  const tracks: Record<string, string> = {};
  const beds: Record<string, string> = {
    breaking:
      'aevalsrc=0.16*sin(2*PI*110*t)+0.09*sin(2*PI*165*t)+0.05*sin(2*PI*220*t):s=44100:d=12',
    bulletin:
      'aevalsrc=0.10*sin(2*PI*98*t)+0.07*sin(2*PI*147*t)+0.04*sin(2*PI*196*t):s=44100:d=12',
    urgent:
      'aevalsrc=0.14*sin(2*PI*130*t)+0.10*sin(2*PI*196*t)+0.06*sin(2*PI*260*t):s=44100:d=12',
  };

  for (const track of BUILTIN_MUSIC) {
    const dest = audioPath(track.fileName);
    const expr = beds[track.id];
    const ok = await writeIfMissing(dest, [
      '-f',
      'lavfi',
      '-i',
      expr,
      '-af',
      'afade=t=in:st=0:d=0.4,afade=t=out:st=11.4:d=0.6,volume=0.85',
      '-c:a',
      'pcm_s16le',
    ]);
    if (ok) {
      tracks[track.id] = fileUri(dest);
    }
  }

  const whoosh = audioPath('gfx_whoosh.wav');
  await writeIfMissing(whoosh, [
    '-f',
    'lavfi',
    '-i',
    'anoisesrc=color=pink:sample_rate=44100:duration=0.42',
    '-af',
    'afade=t=in:d=0.04,afade=t=out:st=0.18:d=0.24,volume=0.7',
    '-c:a',
    'pcm_s16le',
  ]);

  const boom = audioPath('gfx_boom.wav');
  await writeIfMissing(boom, [
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=62:sample_rate=44100:duration=0.48',
    '-af',
    'afade=t=out:st=0.06:d=0.42,volume=0.9',
    '-c:a',
    'pcm_s16le',
  ]);

  return {
    tracks,
    whoosh: fileUri(whoosh),
    boom: fileUri(boom),
  };
}

export function toAudioFilePath(uri: string): string {
  return toFilePath(uri);
}
