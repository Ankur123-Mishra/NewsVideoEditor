import React, {useMemo} from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Video from 'react-native-video';
import {SAFE_VIDEO_PROPS} from '../common/videoPlayback';
import type {EditorProject, NewsTemplate, RectLayout} from '../../types';
import {ScrollingTicker} from '../editor/ScrollingTicker';

interface NewsFramePreviewProps {
  template: NewsTemplate;
  project: EditorProject;
  width: number;
  playing?: boolean;
  muted?: boolean;
  style?: StyleProp<ViewStyle>;
  showPlaceholderVideo?: boolean;
}

function absRect(layout: RectLayout, canvasW: number, canvasH: number) {
  return {
    left: layout.x * canvasW,
    top: layout.y * canvasH,
    width: layout.width * canvasW,
    height: layout.height * canvasH,
  };
}

export function NewsFramePreview({
  template,
  project,
  width,
  playing = false,
  muted = true,
  style,
  showPlaceholderVideo = true,
}: NewsFramePreviewProps) {
  const height = width / template.layout.canvasAspectRatio;
  const L = template.layout;

  const videoRect = useMemo(
    () => absRect(L.videoArea, width, height),
    [L.videoArea, width, height],
  );
  const logoRect = useMemo(
    () => absRect(L.logoArea, width, height),
    [L.logoArea, width, height],
  );
  const bannerRect = useMemo(
    () => absRect(L.breakingBannerArea, width, height),
    [L.breakingBannerArea, width, height],
  );
  const liveRect = useMemo(
    () => absRect(L.liveIndicatorArea, width, height),
    [L.liveIndicatorArea, width, height],
  );
  const headlineRect = useMemo(
    () => absRect(L.headlineArea, width, height),
    [L.headlineArea, width, height],
  );
  const secondaryRect = useMemo(
    () => absRect(L.secondaryHeadlineArea, width, height),
    [L.secondaryHeadlineArea, width, height],
  );
  const locationRect = useMemo(
    () => absRect(L.locationArea, width, height),
    [L.locationArea, width, height],
  );
  const tickerRect = useMemo(
    () => absRect(L.tickerArea, width, height),
    [L.tickerArea, width, height],
  );

  const resizeMode =
    project.videoPlacement.fitMode === 'fit' ? 'contain' : 'cover';

  return (
    <View
      style={[
        styles.canvas,
        {
          width,
          height,
          backgroundColor: project.background.framePrimary,
          borderColor: project.background.frameAccent,
        },
        style,
      ]}>
      <View
        style={[
          styles.innerFrame,
          {
            backgroundColor: project.background.frameSecondary,
          },
        ]}
      />

      {/* Video area */}
      <View style={[styles.absolute, videoRect, styles.videoClip]}>
        {project.video?.uri ? (
          <Video
            source={{uri: project.video.uri}}
            style={[
              styles.video,
              {
                transform: [
                  {scale: project.videoPlacement.scale},
                  {translateX: project.videoPlacement.offsetX},
                  {translateY: project.videoPlacement.offsetY},
                ],
              },
            ]}
            resizeMode={resizeMode}
            paused={!playing}
            muted={muted}
            repeat
            controls={false}
            {...SAFE_VIDEO_PROPS}
          />
        ) : showPlaceholderVideo ? (
          <View style={styles.videoPlaceholder}>
            <Text style={styles.placeholderLabel}>VIDEO</Text>
            <Text style={styles.placeholderHint}>Import from gallery</Text>
          </View>
        ) : null}
      </View>

      {/* Breaking / special banner */}
      {project.graphics.showBreakingBanner ? (
        <View
          style={[
            styles.absolute,
            bannerRect,
            styles.banner,
            {backgroundColor: project.graphics.bannerBackgroundColor},
          ]}>
          <Text
            numberOfLines={1}
            style={[
              styles.bannerText,
              {color: project.graphics.bannerTextColor},
            ]}>
            {project.graphics.breakingText}
          </Text>
        </View>
      ) : null}

      {/* LIVE indicator */}
      {project.graphics.showLiveIndicator ? (
        <View style={[styles.absolute, liveRect, styles.liveBadge]}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>{project.graphics.liveText}</Text>
        </View>
      ) : null}

      {/* Logo */}
      {project.logo.visible && project.logo.uri ? (
        <Image
          source={{uri: project.logo.uri}}
          style={[
            styles.absolute,
            {
              left: logoRect.left + project.logo.offsetX,
              top: logoRect.top + project.logo.offsetY,
              width: project.logo.width,
              height: project.logo.height,
            },
          ]}
          resizeMode="contain"
        />
      ) : project.logo.visible ? (
        <View style={[styles.absolute, logoRect, styles.logoPlaceholder]}>
          <Text style={styles.logoPlaceholderText}>LOGO</Text>
        </View>
      ) : null}

      {/* Location */}
      {project.headlines.location.visible ? (
        <View
          style={[
            styles.absolute,
            locationRect,
            {
              backgroundColor: project.headlines.location.backgroundColor,
              justifyContent: 'center',
              paddingHorizontal: 8,
            },
          ]}>
          <Text
            numberOfLines={1}
            style={{
              color: project.headlines.location.color,
              fontSize: project.headlines.location.fontSize,
              fontWeight: '700',
              textAlign: project.headlines.location.align,
            }}>
            {project.headlines.location.text}
          </Text>
        </View>
      ) : null}

      {/* Secondary headline strip */}
      {project.headlines.secondary.visible ? (
        <View
          style={[
            styles.absolute,
            secondaryRect,
            {
              backgroundColor: project.headlines.secondary.backgroundColor,
              justifyContent: 'center',
              paddingHorizontal: 8,
            },
          ]}>
          <Text
            numberOfLines={1}
            style={{
              color: project.headlines.secondary.color,
              fontSize: project.headlines.secondary.fontSize,
              fontWeight: '600',
              textAlign: project.headlines.secondary.align,
            }}>
            {project.headlines.secondary.text}
          </Text>
        </View>
      ) : null}

      {/* Main headline */}
      {project.headlines.main.visible ? (
        <View
          style={[
            styles.absolute,
            headlineRect,
            {
              backgroundColor:
                project.headlines.main.backgroundColor ||
                project.background.headlineBackground,
              justifyContent: 'center',
              paddingHorizontal: 10,
            },
          ]}>
          <Text
            numberOfLines={2}
            style={{
              color: project.headlines.main.color,
              fontSize: project.headlines.main.fontSize,
              fontWeight: '800',
              textAlign: project.headlines.main.align,
            }}>
            {project.headlines.main.text}
          </Text>
        </View>
      ) : null}

      {/* Ticker */}
      <View style={[styles.absolute, tickerRect]}>
        <ScrollingTicker
          config={{
            ...project.ticker,
            backgroundColor:
              project.ticker.backgroundColor ||
              project.background.tickerBackground,
          }}
          height={tickerRect.height}
          playing
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: 4,
  },
  innerFrame: {
    ...StyleSheet.absoluteFill,
    opacity: 0.35,
  },
  absolute: {
    position: 'absolute',
  },
  videoClip: {
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  videoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0A0F18',
  },
  placeholderLabel: {
    color: '#E5E7EB',
    fontWeight: '800',
    fontSize: 18,
    letterSpacing: 2,
  },
  placeholderHint: {
    color: '#9CA3AF',
    marginTop: 6,
    fontSize: 12,
  },
  banner: {
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 2,
  },
  bannerText: {
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 1,
  },
  liveBadge: {
    backgroundColor: '#DC2626',
    borderRadius: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFF',
  },
  liveText: {
    color: '#FFF',
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 1,
  },
  logoPlaceholder: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  logoPlaceholderText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '700',
  },
});
