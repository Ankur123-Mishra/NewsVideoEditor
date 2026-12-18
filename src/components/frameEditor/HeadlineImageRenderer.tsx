import React, {
  type ElementRef,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {captureRef} from 'react-native-view-shot';

/** On-screen (logical) width the text is laid out at before being captured. */
const LOGICAL_WIDTH = 320;
/** Time given to the native side to lay out and paint the text. */
const PAINT_DELAY_MS = 120;

export interface HeadlineImageSpec {
  text: string;
  /** final image size in pixels */
  width: number;
  height: number;
  fontWeight: '600' | '700' | '800' | '900';
  color: string;
  backgroundColor?: string;
  fontScale?: number;
}

export interface HeadlineImageRendererHandle {
  /** Draws one headline on a white bar and resolves with the PNG file path. */
  render: (spec: HeadlineImageSpec) => Promise<string>;
}

interface Pending {
  resolve: (path: string) => void;
  reject: (error: unknown) => void;
}

/**
 * Hidden helper used by the exporter: it paints headline text exactly like the
 * live preview does (white bar, red text) and captures it as a PNG, which
 * FFmpeg then overlays on the frame video.
 *
 * The bar is laid out at the top of the window so `captureRef` can snapshot it.
 * The parent screen must cover that area with an opaque layer that also fills
 * the status-bar inset; otherwise older Android phones show the last headline
 * (usually the bottom heading) inside the status bar for the whole export.
 */
export const HeadlineImageRenderer = forwardRef<HeadlineImageRendererHandle>(
  function HeadlineImageRendererInner(_props, ref) {
    const [spec, setSpec] = useState<HeadlineImageSpec | null>(null);
    const viewRef = useRef<ElementRef<typeof View>>(null);
    const pending = useRef<Pending | null>(null);

    useImperativeHandle(ref, () => ({
      render: next =>
        new Promise<string>((resolve, reject) => {
          pending.current = {resolve, reject};
          // new object each time so identical texts are still re-captured
          setSpec({...next});
        }),
    }));

    useEffect(() => {
      if (!spec) {
        return;
      }
      let cancelled = false;
      const timer = setTimeout(async () => {
        const job = pending.current;
        pending.current = null;
        try {
          const uri = await captureRef(viewRef, {
            format: 'png',
            quality: 1,
            result: 'tmpfile',
            width: spec.width,
            height: spec.height,
            sizeUnit: 'px',
          });
          if (!cancelled) {
            // Unmount before the next headline (and before encode) so the last
            // bar cannot stay painted in the status-bar area.
            setSpec(null);
            job?.resolve(uri.replace(/^file:\/\//, ''));
          }
        } catch (e) {
          if (!cancelled) {
            setSpec(null);
            job?.reject(e);
          }
        }
      }, PAINT_DELAY_MS);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }, [spec]);

    useEffect(
      () => () => {
        pending.current?.reject(new Error('Export screen was closed.'));
        pending.current = null;
      },
      [],
    );

    if (!spec) {
      return null;
    }

    const logicalHeight = (LOGICAL_WIDTH * spec.height) / spec.width;
    return (
      <View
        ref={viewRef}
        collapsable={false}
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[
          styles.bar,
          {
            width: LOGICAL_WIDTH,
            height: logicalHeight,
            backgroundColor: spec.backgroundColor ?? '#FFFFFF',
          },
        ]}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.4}
          style={{
            color: spec.color,
            fontWeight: spec.fontWeight,
            fontSize: logicalHeight * (spec.fontScale ?? 0.58),
            paddingHorizontal: logicalHeight * 0.25,
          }}>
          {spec.text}
        </Text>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 0,
    elevation: 0,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
});
