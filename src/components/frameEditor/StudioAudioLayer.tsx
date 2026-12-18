import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import Video, {type VideoRef} from 'react-native-video';
import type {StudioAudioSettings} from '../../types';
import {SAFE_VIDEO_PROPS} from '../common/videoPlayback';

interface StudioAudioLayerProps {
  playing: boolean;
  audio: StudioAudioSettings;
  whooshUri: string;
  boomUri: string;
  cue: {id: number; kind: 'whoosh' | 'boom'} | null;
}

export function StudioAudioLayer({
  playing,
  audio,
  whooshUri,
  boomUri,
  cue,
}: StudioAudioLayerProps) {
  const whooshRef = useRef<VideoRef>(null);
  const boomRef = useRef<VideoRef>(null);
  const attachedRef = useRef<VideoRef>(null);
  const [gfxPlaying, setGfxPlaying] = useState<'whoosh' | 'boom' | null>(null);

  useEffect(() => {
    if (!cue || !audio.gfxEnabled || audio.gfxVolume <= 0) {
      return;
    }
    setGfxPlaying(cue.kind);
    try {
      if (cue.kind === 'whoosh') {
        whooshRef.current?.seek(0);
      } else {
        boomRef.current?.seek(0);
      }
    } catch {
      // ignore
    }
    const id = setTimeout(() => setGfxPlaying(null), 700);
    return () => clearTimeout(id);
  }, [audio.gfxEnabled, audio.gfxVolume, cue]);

  useEffect(() => {
    if (!audio.attachedUri) {
      return;
    }
    try {
      attachedRef.current?.seek(0);
    } catch {
      // ignore
    }
  }, [audio.attachedUri, playing]);

  return (
    <View pointerEvents="none" style={styles.hidden}>
      {audio.musicUri ? (
        <Video
          source={{uri: audio.musicUri}}
          paused={!playing || audio.musicVolume <= 0}
          volume={audio.musicVolume}
          repeat
          muted={false}
          style={styles.hidden}
          {...SAFE_VIDEO_PROPS}
        />
      ) : null}
      {audio.attachedUri ? (
        <Video
          ref={attachedRef}
          source={{uri: audio.attachedUri}}
          paused={!playing || audio.attachedVolume <= 0}
          volume={audio.attachedVolume}
          repeat={audio.attachedSource === 'file'}
          muted={false}
          style={styles.hidden}
          {...SAFE_VIDEO_PROPS}
        />
      ) : null}
      {whooshUri ? (
        <Video
          ref={whooshRef}
          source={{uri: whooshUri}}
          paused={gfxPlaying !== 'whoosh' || !audio.gfxEnabled}
          volume={audio.gfxVolume}
          muted={false}
          style={styles.hidden}
          {...SAFE_VIDEO_PROPS}
        />
      ) : null}
      {boomUri ? (
        <Video
          ref={boomRef}
          source={{uri: boomUri}}
          paused={gfxPlaying !== 'boom' || !audio.gfxEnabled}
          volume={audio.gfxVolume}
          muted={false}
          style={styles.hidden}
          {...SAFE_VIDEO_PROPS}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: {
    width: 0,
    height: 0,
    opacity: 0,
  },
});
