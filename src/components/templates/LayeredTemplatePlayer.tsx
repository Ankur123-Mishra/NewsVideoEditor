import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import type {
  EditorProject,
  HeadlineMotion,
  NewsTemplate,
  StudioNewsExtras,
  StudioSection,
} from '../../types';
import {TimelineBar} from '../frameEditor/TimelineBar';
import {
  TEMPLATE_PHOTO_TIME,
  templateTimelineDuration,
} from '../../templates/slotClips';
import {
  LayeredTemplatePreview,
  type LayeredSectionPress,
} from './LayeredTemplatePreview';
import {Colors} from '../../constants/theme';

interface LayeredTemplatePlayerProps {
  template: NewsTemplate;
  project: EditorProject;
  width: number;
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
  muted?: boolean;
  clipVolume?: number;
  bytesVolume?: number;
  headlineSeconds?: number;
  headlineMotion?: HeadlineMotion;
  news?: StudioNewsExtras;
  onNewsChange?: (patch: Partial<StudioNewsExtras>) => void;
  photoTime?: number;
  autoPlay?: boolean;
  interactive?: boolean;
  activeSlot?: number;
  selectedSection?: StudioSection;
  onSectionPress?: (press: LayeredSectionPress) => void;
}

function maxSlotDuration(
  project: EditorProject,
  photoTime: number,
): number {
  const slotCount = Math.max(
    1,
    project.slotVideos?.length ?? 0,
    Object.keys(project.slotClips ?? {}).length,
  );
  return templateTimelineDuration(project, slotCount, photoTime);
}

export function LayeredTemplatePlayer({
  template,
  project,
  width,
  playing,
  onPlayingChange,
  muted = false,
  clipVolume = 1,
  bytesVolume = 1,
  headlineSeconds = 4,
  headlineMotion = 'slide',
  news,
  onNewsChange,
  photoTime = TEMPLATE_PHOTO_TIME,
  autoPlay = true,
  interactive = false,
  activeSlot = 0,
  selectedSection,
  onSectionPress,
}: LayeredTemplatePlayerProps) {
  const [time, setTime] = useState(0);
  const [bgDuration, setBgDuration] = useState(12);
  const duration = useMemo(() => {
    const clipDur = maxSlotDuration(project, photoTime);
    return Math.max(clipDur, bgDuration || 12);
  }, [project, photoTime, bgDuration]);

  const timeRef = useRef(time);
  timeRef.current = time;
  const durationRef = useRef(duration);
  durationRef.current = duration;
  const scrubbingRef = useRef(false);

  // Preview only seeks when this bumps (scrub end / loop) — NOT every clock tick
  const seekTokenRef = useRef(0);
  const [seekToken, setSeekToken] = useState(0);
  const seekTimeRef = useRef(0);
  const [seekTime, setSeekTime] = useState(0);

  useEffect(() => {
    if (autoPlay) {
      onPlayingChange(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Soft clock for the timeline UI only (~4 fps). Does NOT seek slot videos.
  useEffect(() => {
    if (!playing) {
      return;
    }
    const id = setInterval(() => {
      if (scrubbingRef.current) {
        return;
      }
      const next = timeRef.current + 0.25;
      if (next >= durationRef.current) {
        // Soft UI timeline only — do NOT seek slot videos (they use native `repeat`)
        timeRef.current = 0;
        setTime(0);
        return;
      }
      timeRef.current = next;
      setTime(next);
    }, 250);
    return () => clearInterval(id);
  }, [playing]);

  const onSeek = useCallback((seconds: number) => {
    scrubbingRef.current = true;
    timeRef.current = seconds;
    setTime(seconds);
  }, []);

  const onSeekEnd = useCallback((seconds: number) => {
    scrubbingRef.current = false;
    timeRef.current = seconds;
    setTime(seconds);
    seekTimeRef.current = seconds;
    setSeekTime(seconds);
    seekTokenRef.current += 1;
    setSeekToken(seekTokenRef.current);
  }, []);

  const togglePlay = () => onPlayingChange(!playing);

  return (
    <View style={styles.root}>
      {interactive ? (
        <View style={styles.previewTap}>
          <LayeredTemplatePreview
            templateId={template.id}
            project={project}
            width={width}
            playing={playing}
            muted={muted}
            clipVolume={clipVolume}
            bytesVolume={bytesVolume}
            headlineSeconds={headlineSeconds}
            headlineMotion={headlineMotion}
            news={news}
            onNewsChange={onNewsChange}
            seekToken={seekToken}
            seekTime={seekTime}
            previewTime={time}
            photoTime={photoTime}
            onBackgroundDuration={setBgDuration}
            interactive
            activeSlot={activeSlot}
            selectedSection={selectedSection}
            onSectionPress={onSectionPress}
          />
        </View>
      ) : (
        <Pressable onPress={togglePlay} style={styles.previewTap}>
          <LayeredTemplatePreview
            templateId={template.id}
            project={project}
            width={width}
            playing={playing}
            muted={muted}
            clipVolume={clipVolume}
            bytesVolume={bytesVolume}
            headlineSeconds={headlineSeconds}
            headlineMotion={headlineMotion}
            news={news}
            onNewsChange={onNewsChange}
            seekToken={seekToken}
            seekTime={seekTime}
            previewTime={time}
            photoTime={photoTime}
            onBackgroundDuration={setBgDuration}
          />
        </Pressable>
      )}

      <View style={styles.transport}>
        <TimelineBar
          playing={playing}
          time={Math.min(time, duration)}
          duration={duration}
          onTogglePlay={togglePlay}
          onSeek={onSeek}
          onSeekEnd={onSeekEnd}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
    alignItems: 'center',
  },
  previewTap: {
    alignItems: 'center',
  },
  transport: {
    width: '100%',
    marginTop: 10,
    paddingHorizontal: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    paddingTop: 8,
  },
});
