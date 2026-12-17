import React, {type ReactNode} from 'react';
import {Pressable, StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import {Colors} from '../../constants/theme';

interface SelectableRegionProps {
  active?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  accessibilityLabel?: string;
}

/** Canvas hit-target with the same accent ring used by video-frame slots. */
export function SelectableRegion({
  active,
  onPress,
  style,
  children,
  accessibilityLabel,
}: SelectableRegionProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      style={[styles.root, style]}>
      {children}
      {active ? <View pointerEvents="none" style={styles.ring} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
  },
  ring: {
    ...StyleSheet.absoluteFill,
    borderWidth: 2,
    borderColor: Colors.accentSoft,
  },
});
