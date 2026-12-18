import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, StyleSheet, Text, View} from 'react-native';
import type {HeadlineMotion} from '../../types';

const SCROLL_MS = 550;

interface HeadlineBarTextProps {
  /** which headline (0-based) is current; a change triggers the scroll */
  index: number;
  text: string;
  width: number;
  height: number;
  color: string;
  /** font weight: bottom bar is heavier than the top bar */
  fontWeight: '600' | '700' | '800' | '900';
  /** animate the scroll only while the timeline is playing */
  animate: boolean;
  motion?: HeadlineMotion;
  backgroundColor?: string;
}

/**
 * Writes a headline inside a bar. When the next headline arrives the chosen
 * motion plays: slide, fade, zoom, rise, wipe, typewriter, or a hard cut.
 */
export function HeadlineBarText({
  index,
  text,
  width,
  height,
  color,
  fontWeight,
  animate,
  motion = 'slide',
  backgroundColor = '#FFFFFF',
}: HeadlineBarTextProps) {
  const progress = useRef(new Animated.Value(1)).current;
  const [shown, setShown] = useState({index, text});
  const [leaving, setLeaving] = useState<{index: number; text: string} | null>(
    null,
  );
  const [typed, setTyped] = useState(text);
  const shownRef = useRef(shown);
  shownRef.current = shown;

  useEffect(() => {
    const current = shownRef.current;
    if (current.index === index && current.text === text) {
      return;
    }
    if (!animate || current.index === index || motion === 'cut') {
      progress.stopAnimation();
      progress.setValue(1);
      setLeaving(null);
      setShown({index, text});
      setTyped(text);
      return;
    }
    setLeaving(current);
    setShown({index, text});
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: SCROLL_MS,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: motion !== 'wipe',
    }).start(({finished}) => {
      if (finished) {
        setLeaving(null);
      }
    });
  }, [index, text, animate, motion, progress]);

  useEffect(() => {
    if (motion !== 'typewriter' || !animate) {
      setTyped(shown.text);
      return;
    }
    setTyped('');
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setTyped(shown.text.slice(0, i));
      if (i >= shown.text.length) {
        clearInterval(id);
      }
    }, 28);
    return () => clearInterval(id);
  }, [animate, motion, shown.text]);

  const incomingX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-width, 0],
  });
  const outgoingX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -width],
  });
  const incomingY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [height, 0],
  });
  const fadeIn = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const fadeOut = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });
  const zoomIn = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.72, 1],
  });
  const wipeW = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, width],
  });

  let incomingStyle: object | null = null;
  let outgoingStyle: object | null = leaving
    ? {transform: [{translateX: outgoingX}]}
    : null;
  if (motion === 'fade' || motion === 'typewriter') {
    incomingStyle = {opacity: fadeIn};
    outgoingStyle = leaving ? {opacity: fadeOut} : null;
  } else if (motion === 'zoom') {
    incomingStyle = {opacity: fadeIn, transform: [{scale: zoomIn}]};
    outgoingStyle = leaving ? {opacity: fadeOut} : null;
  } else if (motion === 'rise') {
    incomingStyle = {transform: [{translateY: incomingY}]};
    outgoingStyle = leaving ? {opacity: fadeOut} : null;
  } else if (motion === 'wipe') {
    incomingStyle = null;
    outgoingStyle = leaving ? {opacity: fadeOut} : null;
  } else if (motion === 'cut') {
    incomingStyle = null;
    outgoingStyle = null;
  } else if (leaving) {
    incomingStyle = {transform: [{translateX: incomingX}]};
  }

  const fontSize = height * 0.58;
  const textStyle = [styles.text, {fontSize, color, fontWeight}];
  const shownText = motion === 'typewriter' ? typed : shown.text;

  return (
    <View style={[styles.clip, {width, height, backgroundColor}]}>
      {leaving && motion !== 'cut' ? (
        <Animated.View style={[styles.line, outgoingStyle]}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={textStyle}>
            {leaving.text}
          </Text>
        </Animated.View>
      ) : null}
      {motion === 'wipe' ? (
        <Animated.View style={[styles.wipe, {width: wipeW, height}]}>
          <View style={[styles.line, {width}]}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
              style={textStyle}>
              {shownText}
            </Text>
          </View>
        </Animated.View>
      ) : (
        <Animated.View style={[styles.line, incomingStyle]}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={textStyle}>
            {shownText}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
    justifyContent: 'center',
  },
  line: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  wipe: {
    overflow: 'hidden',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '800',
  },
});
