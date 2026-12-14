import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {TickerConfig} from '../../types';

interface ScrollingTickerProps {
  config: TickerConfig;
  height: number;
  playing?: boolean;
}

export function ScrollingTicker({
  config,
  height,
  playing = true,
}: ScrollingTickerProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const [containerWidth, setContainerWidth] = useState(0);
  const [textWidth, setTextWidth] = useState(0);
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  const tickerText = useMemo(() => {
    const parts = config.messages.map(m => m.text.trim()).filter(Boolean);
    if (!parts.length) {
      return 'Add ticker messages';
    }
    return `${parts.join('   |   ')}   |   `;
  }, [config.messages]);

  useEffect(() => {
    animationRef.current?.stop();
    translateX.setValue(0);

    if (!playing || !config.visible || containerWidth <= 0 || textWidth <= 0) {
      return;
    }

    const distance = textWidth + containerWidth;
    const duration = Math.max(4000, (distance / Math.max(config.speed, 10)) * 1000);

    const loop = Animated.loop(
      Animated.timing(translateX, {
        toValue: -textWidth,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    translateX.setValue(containerWidth);
    animationRef.current = loop;
    loop.start();

    return () => {
      loop.stop();
    };
  }, [
    playing,
    config.visible,
    config.speed,
    containerWidth,
    textWidth,
    tickerText,
    translateX,
  ]);

  if (!config.visible) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        {
          height,
          backgroundColor: config.backgroundColor,
        },
      ]}
      onLayout={(e: LayoutChangeEvent) =>
        setContainerWidth(e.nativeEvent.layout.width)
      }>
      <Animated.View
        style={[
          styles.track,
          {
            transform: [{translateX}],
          },
        ]}>
        <Text
          onLayout={e => setTextWidth(e.nativeEvent.layout.width)}
          numberOfLines={1}
          style={[
            styles.text,
            {
              color: config.textColor,
              fontSize: config.fontSize,
              lineHeight: height,
            },
          ]}>
          {tickerText}
          {tickerText}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
