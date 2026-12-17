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
import type {
  EditorProject,
  NewsTemplate,
  RectLayout,
  StudioSection,
} from '../../types';
import {ScrollingTicker} from '../editor/ScrollingTicker';
import {SelectableRegion} from '../editor/SelectableRegion';
import {
  LayeredTemplatePreview,
  type LayeredSectionPress,
} from './LayeredTemplatePreview';

export type {LayeredSectionPress};

interface NewsFramePreviewProps {
  template: NewsTemplate;
  project: EditorProject;
  width: number;
  playing?: boolean;
  muted?: boolean;
  style?: StyleProp<ViewStyle>;
  showPlaceholderVideo?: boolean;
  interactive?: boolean;
  activeSlot?: number;
  selectedSection?: StudioSection;
  onSectionPress?: (press: LayeredSectionPress) => void;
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
  interactive = false,
  activeSlot = 0,
  selectedSection,
  onSectionPress,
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

  if (template.renderMode === 'layered') {
    return (
      <LayeredTemplatePreview
        templateId={template.id}
        project={project}
        width={width}
        playing={playing}
        muted={muted}
        style={style}
        interactive={interactive}
        activeSlot={activeSlot}
        selectedSection={selectedSection}
        onSectionPress={onSectionPress}
      />
    );
  }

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

      {interactive ? (
        <SelectableRegion
          accessibilityLabel="Background"
          onPress={() => onSectionPress?.({section: 'background'})}
          style={StyleSheet.absoluteFill}
        />
      ) : null}

      {/* Video area */}
      <SelectableRegion
        active={interactive && selectedSection === 'video'}
        accessibilityLabel="Video slot"
        onPress={
          interactive
            ? () => onSectionPress?.({section: 'video', slot: 0})
            : undefined
        }
        style={[videoRect, styles.videoClip]}>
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
            <Text style={styles.placeholderHint}>
              {interactive ? 'Tap to add media' : 'Import from gallery'}
            </Text>
          </View>
        ) : null}
      </SelectableRegion>

      {/* Breaking / special banner */}
      {project.graphics.showBreakingBanner ? (
        <SelectableRegion
          active={interactive && selectedSection === 'graphics'}
          accessibilityLabel="Breaking banner"
          onPress={
            interactive
              ? () => onSectionPress?.({section: 'graphics'})
              : undefined
          }
          style={[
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
        </SelectableRegion>
      ) : null}

      {/* LIVE indicator */}
      {project.graphics.showLiveIndicator ? (
        <SelectableRegion
          active={interactive && selectedSection === 'graphics'}
          accessibilityLabel="Live indicator"
          onPress={
            interactive
              ? () => onSectionPress?.({section: 'graphics'})
              : undefined
          }
          style={[liveRect, styles.liveBadge]}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>{project.graphics.liveText}</Text>
        </SelectableRegion>
      ) : null}

      {/* Logo */}
      {project.logo.visible && project.logo.uri ? (
        <SelectableRegion
          active={interactive && selectedSection === 'logo'}
          accessibilityLabel="Logo"
          onPress={
            interactive ? () => onSectionPress?.({section: 'logo'}) : undefined
          }
          style={{
            left: logoRect.left + project.logo.offsetX,
            top: logoRect.top + project.logo.offsetY,
            width: project.logo.width,
            height: project.logo.height,
          }}>
          <Image
            source={{uri: project.logo.uri}}
            style={styles.video}
            resizeMode="contain"
          />
        </SelectableRegion>
      ) : project.logo.visible || interactive ? (
        <SelectableRegion
          active={interactive && selectedSection === 'logo'}
          accessibilityLabel="Logo"
          onPress={
            interactive ? () => onSectionPress?.({section: 'logo'}) : undefined
          }
          style={[logoRect, styles.logoPlaceholder]}>
          <Text style={styles.logoPlaceholderText}>LOGO</Text>
        </SelectableRegion>
      ) : null}

      {/* Location */}
      {project.headlines.location.visible ? (
        <SelectableRegion
          active={interactive && selectedSection === 'headline'}
          accessibilityLabel="Location"
          onPress={
            interactive
              ? () => onSectionPress?.({section: 'headline'})
              : undefined
          }
          style={[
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
        </SelectableRegion>
      ) : null}

      {/* Secondary headline strip */}
      {project.headlines.secondary.visible ? (
        <SelectableRegion
          active={interactive && selectedSection === 'headline'}
          accessibilityLabel="Secondary headline"
          onPress={
            interactive
              ? () => onSectionPress?.({section: 'headline'})
              : undefined
          }
          style={[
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
        </SelectableRegion>
      ) : null}

      {/* Main headline */}
      {project.headlines.main.visible ? (
        <SelectableRegion
          active={interactive && selectedSection === 'headline'}
          accessibilityLabel="Main headline"
          onPress={
            interactive
              ? () => onSectionPress?.({section: 'headline'})
              : undefined
          }
          style={[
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
        </SelectableRegion>
      ) : null}

      {/* Ticker */}
      <SelectableRegion
        active={interactive && selectedSection === 'ticker'}
        accessibilityLabel="Ticker"
        onPress={
          interactive ? () => onSectionPress?.({section: 'ticker'}) : undefined
        }
        style={tickerRect}>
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
      </SelectableRegion>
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
