import React, {useEffect, useRef} from 'react';
import {Animated, Easing, Pressable, StyleSheet} from 'react-native';
import type {StyleProp, ViewStyle} from 'react-native';

export interface PxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface AnimatedSlotProps {
  /** Size/position the slot is laid out at (never changes while animating). */
  rest: PxRect;
  /** Where the slot should currently appear. */
  target: PxRect;
  /** Duration used to glide between two frame-video position updates. */
  glideMs: number;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * A clip slot that follows the moving green area of the frame video using
 * GPU transforms only. The inner clip is laid out once, so it never re-sizes
 * (no flicker / shaking) and the movement is glided between updates.
 */
export function AnimatedSlot({
  rest,
  target,
  glideMs,
  onPress,
  style,
  children,
}: AnimatedSlotProps) {
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const sx = useRef(new Animated.Value(1)).current;
  const sy = useRef(new Animated.Value(1)).current;
  const mounted = useRef(false);

  const nextTx = target.x + target.width / 2 - (rest.x + rest.width / 2);
  const nextTy = target.y + target.height / 2 - (rest.y + rest.height / 2);
  const nextSx = rest.width > 0 ? target.width / rest.width : 1;
  const nextSy = rest.height > 0 ? target.height / rest.height : 1;

  useEffect(() => {
    // Skip the animation for the very first value and for pure rest state.
    const still =
      Math.abs(nextTx) < 0.01 &&
      Math.abs(nextTy) < 0.01 &&
      Math.abs(nextSx - 1) < 0.0005 &&
      Math.abs(nextSy - 1) < 0.0005;
    if (!mounted.current || still || glideMs <= 0) {
      mounted.current = true;
      tx.setValue(nextTx);
      ty.setValue(nextTy);
      sx.setValue(nextSx);
      sy.setValue(nextSy);
      return;
    }
    const cfg = {
      duration: glideMs,
      easing: Easing.linear,
      useNativeDriver: true,
    };
    const anim = Animated.parallel([
      Animated.timing(tx, {...cfg, toValue: nextTx}),
      Animated.timing(ty, {...cfg, toValue: nextTy}),
      Animated.timing(sx, {...cfg, toValue: nextSx}),
      Animated.timing(sy, {...cfg, toValue: nextSy}),
    ]);
    anim.start();
    return () => anim.stop();
  }, [nextTx, nextTy, nextSx, nextSy, glideMs, tx, ty, sx, sy]);

  return (
    <Animated.View
      collapsable={false}
      style={[
        styles.root,
        {
          left: rest.x,
          top: rest.y,
          width: rest.width,
          height: rest.height,
          transform: [
            {translateX: tx},
            {translateY: ty},
            {scaleX: sx},
            {scaleY: sy},
          ],
        },
      ]}>
      <Pressable style={[StyleSheet.absoluteFill, style]} onPress={onPress}>
        {children}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {position: 'absolute', overflow: 'hidden', backgroundColor: '#000'},
});
