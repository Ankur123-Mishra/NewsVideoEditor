import {clipDuration, slotDuration} from '../frames/timeline';
import type {EditorProject, FrameClip, VideoAsset} from '../types';

export const TEMPLATE_PHOTO_TIME = 2;

export function clipToVideoAsset(clip: FrameClip): VideoAsset {
  return {
    uri: clip.uri,
    localPath: clip.uri,
    duration: clip.type === 'photo' ? TEMPLATE_PHOTO_TIME : clip.duration,
    width: 1280,
    height: 720,
    fileName: clip.fileName,
  };
}

export function videoAssetToClip(video: VideoAsset, slot: number): FrameClip {
  return {
    id: `legacy_${slot}_${video.uri}`,
    uri: video.uri,
    type: 'video',
    duration: video.duration,
    fileName: video.fileName,
  };
}

export function slotClipsOf(
  project: EditorProject,
  slot: number,
): FrameClip[] {
  const stored = project.slotClips;
  if (stored && Object.prototype.hasOwnProperty.call(stored, String(slot))) {
    return stored[String(slot)] ?? [];
  }
  const media =
    project.slotVideos?.[slot] ?? (slot === 0 ? project.video : null);
  return media?.uri ? [videoAssetToClip(media, slot)] : [];
}

export function templateSlotCount(project: EditorProject, fallback = 1): number {
  return Math.max(
    fallback,
    project.slotVideos?.length ?? 0,
    Object.keys(project.slotClips ?? {}).length,
  );
}

export function templateHasMedia(project: EditorProject | null | undefined): boolean {
  if (!project) {
    return false;
  }
  if (project.video?.uri) {
    return true;
  }
  if (project.slotVideos?.some(v => v?.uri)) {
    return true;
  }
  return Object.values(project.slotClips ?? {}).some(list => list.length > 0);
}

export function templateTimelineDuration(
  project: EditorProject,
  slotCount: number,
  photoTime = TEMPLATE_PHOTO_TIME,
): number {
  let max = 0;
  for (let slot = 0; slot < slotCount; slot++) {
    const duration = slotDuration(slotClipsOf(project, slot), photoTime);
    if (duration > max) {
      max = duration;
    }
  }
  return max > 0 ? max : 15;
}

export function patchSlotClips(
  project: EditorProject,
  slot: number,
  clips: FrameClip[],
  slotCount: number,
): Partial<EditorProject> {
  const nextClips: Record<string, FrameClip[]> = {
    ...(project.slotClips ?? {}),
  };
  nextClips[String(slot)] = clips;

  const slotVideos: (VideoAsset | null)[] = Array.from(
    {length: slotCount},
    (_, index) => {
      const list =
        index === slot ? clips : slotClipsOf({...project, slotClips: nextClips}, index);
      return list[0] ? clipToVideoAsset(list[0]) : null;
    },
  );

  return {
    slotClips: nextClips,
    slotVideos,
    video: slotVideos[0] ?? slotVideos.find(Boolean) ?? null,
  };
}

export function clipPlayDuration(clip: FrameClip, photoTime = TEMPLATE_PHOTO_TIME) {
  return clipDuration(clip, photoTime);
}
