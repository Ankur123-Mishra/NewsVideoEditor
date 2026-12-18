import React, {useCallback, useEffect, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {SlotPlayer} from './SlotPlayer';
import type {
  FrameClip,
  PictureSettings,
  TransitionId,
} from '../../types';

interface SlotStageProps {
  clips: FrameClip[];
  index: number;
  width: number;
  height: number;
  playing: boolean;
  muted: boolean;
  volume?: number;
  localTime: number;
  seekToken: number;
  transition: TransitionId;
  previewToken: number;
  picture: PictureSettings;
  onDuration?: (clipId: string, duration: number) => void;
}

/**
 * Keeps the current clip on screen until the next clip's first frame is ready.
 * Unmounting a video the instant the timeline crosses a clip boundary was
 * flashing the slot black (especially the 3rd / 4K clip).
 */
export function SlotStage({
  clips,
  index,
  width,
  height,
  playing,
  muted,
  volume = 1,
  localTime,
  seekToken,
  transition,
  previewToken,
  picture,
  onDuration,
}: SlotStageProps) {
  const target = clips[index];
  const [heldId, setHeldId] = useState(target?.id ?? '');
  const [incomingReady, setIncomingReady] = useState(false);
  const held = clips.find(c => c.id === heldId) ?? target;
  const switching = !!target && !!held && target.id !== held.id;
  const swapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const markIncomingReady = useCallback(() => setIncomingReady(true), []);

  useEffect(() => {
    if (!target) {
      return;
    }
    if (!held || !clips.some(c => c.id === held.id)) {
      setHeldId(target.id);
      setIncomingReady(false);
    }
  }, [clips, held, target]);

  useEffect(() => {
    if (incomingReady && target) {
      setHeldId(target.id);
      setIncomingReady(false);
    }
  }, [incomingReady, target]);

  useEffect(() => {
    if (!switching) {
      if (swapTimer.current) {
        clearTimeout(swapTimer.current);
        swapTimer.current = null;
      }
      return;
    }
    swapTimer.current = setTimeout(() => {
      if (target) {
        setHeldId(target.id);
        setIncomingReady(false);
      }
    }, 1800);
    return () => {
      if (swapTimer.current) {
        clearTimeout(swapTimer.current);
        swapTimer.current = null;
      }
    };
  }, [switching, target]);

  if (!target || !held) {
    return null;
  }

  const frontId = incomingReady && switching ? target.id : held.id;
  const layers = switching ? [held, target] : [held];
  const playerProps = {
    width,
    height,
    muted,
    volume,
    seekToken,
    transition,
    previewToken,
    picture,
    onDuration,
  };

  return (
    <View style={[styles.root, {width, height}]} collapsable={false}>
      {layers.map(clip => {
        const front = clip.id === frontId;
        return (
          <View
            key={clip.id}
            collapsable={false}
            pointerEvents={front ? 'auto' : 'none'}
            style={[styles.layer, front ? styles.front : styles.back]}>
            <SlotPlayer
              clip={clip}
              playing={playing && front}
              localTime={clip.id === target.id ? localTime : 0}
              onReady={
                switching && clip.id === target.id
                  ? markIncomingReady
                  : undefined
              }
              {...playerProps}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  layer: {
    ...StyleSheet.absoluteFill,
  },
  front: {
    opacity: 1,
    zIndex: 2,
  },
  back: {
    // Keep opacity at 1 so the incoming TextureView actually decodes.
    // The front layer fully covers it until the first frame is ready.
    opacity: 1,
    zIndex: 1,
  },
});
