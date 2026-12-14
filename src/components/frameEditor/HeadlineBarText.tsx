import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, StyleSheet, Text, View} from 'react-native';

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
}

/**
 * Writes a headline inside a white bar. When the next headline arrives, the
 * old one slides out to the left (right to left) while the new one slides in from the left.
 */
export function HeadlineBarText({
  index,
  text,
  width,
  height,
  color,
  fontWeight,
  animate,
}: HeadlineBarTextProps) {
  const progress = useRef(new Animated.Value(1)).current;
  const [shown, setShown] = useState({index, text});
  const [leaving, setLeaving] = useState<{index: number; text: string} | null>(
    null,
  );
  const shownRef = useRef(shown);
  shownRef.current = shown;

  useEffect(() => {
    const current = shownRef.current;
    if (current.index === index && current.text === text) {
      return;
    }
    if (!animate || current.index === index) {
      // paused / scrubbing / just edited text: no scroll, just swap.
      progress.stopAnimation();
      progress.setValue(1);
      setLeaving(null);
      setShown({index, text});
      return;
    }
    setLeaving(current);
    setShown({index, text});
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: SCROLL_MS,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start(({finished}) => {
      if (finished) {
        setLeaving(null);
      }
    });
  }, [index, text, animate, progress]);

  const incomingX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-width, 0],
  });
  const outgoingX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -width],
  });

  const fontSize = height * 0.58;
  const textStyle = [styles.text, {fontSize, color, fontWeight}];

  return (
    <View style={[styles.clip, {width, height}]}>
      {leaving ? (
        <Animated.View
          style={[styles.line, {transform: [{translateX: outgoingX}]}]}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={textStyle}>
            {leaving.text}
          </Text>
        </Animated.View>
      ) : null}
      <Animated.View
        style={[
          styles.line,
          leaving ? {transform: [{translateX: incomingX}]} : null,
        ]}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          style={textStyle}>
          {shown.text}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  line: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  text: {
    fontWeight: '800',
  },
});
