import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Video, {type VideoRef} from 'react-native-video';
import {SAFE_VIDEO_PROPS} from '../common/videoPlayback';
import {getLayeredAsset} from '../../templates/layeredAssets';
import {
  getLayeredTemplate,
  type NormalizedLayeredTemplate,
} from '../../templates/layeredTemplate';
import type {
  EditorProject,
  FrameClip,
  HeadlineMotion,
  RectLayout,
  StudioNewsExtras,
  StudioSection,
  VideoAsset,
} from '../../types';
import {locateClip} from '../../frames/timeline';
import {
  TEMPLATE_PHOTO_TIME,
  clipToVideoAsset,
  slotClipsOf,
} from '../../templates/slotClips';
import {ScrollingTicker} from '../editor/ScrollingTicker';
import {SelectableRegion} from '../editor/SelectableRegion';
import {LayeredSlotVideo} from './LayeredSlotVideo';
import {HeadlineBarText} from '../frameEditor/HeadlineBarText';
import {ReporterCard} from '../frameEditor/ReporterCard';
import {
  reporterVisibleAt,
  splitNewsLines,
} from '../frameEditor/newsTiming';

export interface LayeredSectionPress {
  section: StudioSection;
  slot?: number;
}

interface LayeredTemplatePreviewProps {
  templateId: string;
  project: EditorProject;
  width: number;
  playing?: boolean;
  muted?: boolean;
  clipVolume?: number;
  bytesVolume?: number;
  headlineSeconds?: number;
  headlineMotion?: HeadlineMotion;
  news?: StudioNewsExtras;
  onNewsChange?: (patch: Partial<StudioNewsExtras>) => void;
  style?: StyleProp<ViewStyle>;
  /** Bumps only on scrub-end / loop — never every frame */
  seekToken?: number;
  seekTime?: number;
  previewTime?: number;
  photoTime?: number;
  onBackgroundDuration?: (seconds: number) => void;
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

function slotVideo(
  project: EditorProject,
  index: number,
): VideoAsset | null {
  if (project.slotVideos?.[index]) {
    return project.slotVideos[index];
  }
  if (index === 0) {
    return project.video;
  }
  return null;
}

function slotClipAt(
  project: EditorProject,
  index: number,
  time: number,
  photoTime: number,
): {clip: FrameClip | null; clips: FrameClip[]} {
  const clips = slotClipsOf(project, index);
  const pos = locateClip(clips, photoTime, time);
  return {clip: pos ? clips[pos.index] : null, clips};
}

function scaleFont(size: number | undefined, canvasW: number, refW: number) {
  const base = size ?? 24;
  return Math.max(8, (base * canvasW) / refW);
}

export function LayeredTemplatePreview({
  templateId,
  project,
  width,
  playing = false,
  muted = true,
  clipVolume = 1,
  bytesVolume = 1,
  headlineSeconds = 4,
  headlineMotion = 'slide',
  news,
  onNewsChange,
  style,
  seekToken = 0,
  seekTime = 0,
  previewTime = 0,
  photoTime = TEMPLATE_PHOTO_TIME,
  onBackgroundDuration,
  interactive = false,
  activeSlot = 0,
  selectedSection,
  onSectionPress,
}: LayeredTemplatePreviewProps) {
  const layered = useMemo(
    () => getLayeredTemplate(templateId),
    [templateId],
  );

  if (!layered) {
    return null;
  }

  return (
    <LayeredCanvas
      layered={layered}
      project={project}
      width={width}
      playing={playing}
      muted={muted}
      clipVolume={clipVolume}
      bytesVolume={bytesVolume}
      headlineSeconds={headlineSeconds}
      headlineMotion={headlineMotion}
      news={news}
      onNewsChange={onNewsChange}
      style={style}
      seekToken={seekToken}
      seekTime={seekTime}
      previewTime={previewTime}
      photoTime={photoTime}
      onBackgroundDuration={onBackgroundDuration}
      interactive={interactive}
      activeSlot={activeSlot}
      selectedSection={selectedSection}
      onSectionPress={onSectionPress}
    />
  );
}

function LayeredCanvas({
  layered,
  project,
  width,
  playing,
  muted,
  clipVolume,
  bytesVolume,
  headlineSeconds,
  headlineMotion,
  news,
  onNewsChange,
  style,
  seekToken,
  seekTime,
  previewTime,
  photoTime,
  onBackgroundDuration,
  interactive,
  activeSlot,
  selectedSection,
  onSectionPress,
}: {
  layered: NormalizedLayeredTemplate;
  project: EditorProject;
  width: number;
  playing: boolean;
  muted: boolean;
  clipVolume: number;
  bytesVolume: number;
  headlineSeconds: number;
  headlineMotion: HeadlineMotion;
  news?: StudioNewsExtras;
  onNewsChange?: (patch: Partial<StudioNewsExtras>) => void;
  style?: StyleProp<ViewStyle>;
  seekToken: number;
  seekTime: number;
  previewTime: number;
  photoTime: number;
  onBackgroundDuration?: (seconds: number) => void;
  interactive: boolean;
  activeSlot: number;
  selectedSection?: StudioSection;
  onSectionPress?: (press: LayeredSectionPress) => void;
}) {
  const height = width / layered.canvasAspectRatio;
  const bgSource = getLayeredAsset(layered.id, layered.backgroundAsset);
  const topBanner = getLayeredAsset(layered.id, layered.topBanner?.asset);
  const bottomBanner = getLayeredAsset(
    layered.id,
    layered.bottomBanner?.asset,
  );
  const defaultLogo = getLayeredAsset(layered.id, layered.logo.defaultAsset);

  const bgRef = useRef<VideoRef>(null);
  const seekTimeRef = useRef(seekTime);
  seekTimeRef.current = seekTime;
  const bgReadyRef = useRef(false);

  const [headlineIndex, setHeadlineIndex] = useState(0);
  const headlineLines = useMemo(() => {
    const custom = (project.headlines.main.text ?? '')
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean);
    if (custom.length > 0) {
      return custom;
    }
    return layered.headlineLines;
  }, [layered.headlineLines, project.headlines.main.text]);

  useEffect(() => {
    if (!playing || headlineLines.length <= 1) {
      return;
    }
    const holdMs = Math.max(2000, headlineSeconds * 1000);
    const id = setInterval(() => {
      setHeadlineIndex(i => (i + 1) % headlineLines.length);
    }, holdMs);
    return () => clearInterval(id);
  }, [headlineSeconds, playing, headlineLines.length]);

  // Seek background only when seekToken bumps (not on every clock tick)
  useEffect(() => {
    if (seekToken <= 0 || !bgReadyRef.current) {
      return;
    }
    try {
      bgRef.current?.seek(Math.max(0, seekTimeRef.current));
    } catch {
      // ignore
    }
  }, [seekToken]);

  const logoUri = project.logo.uri ?? project.logo.localPath;
  const logoRect = absRect(layered.logo.rect, width, height);

  const tickerConfig = useMemo(() => {
    const scrollerLines = splitNewsLines(news?.scrollerText ?? '');
    return {
      ...project.ticker,
      messages:
        scrollerLines.length > 0
          ? scrollerLines.map((text, i) => ({id: `sc_${i}`, text}))
          : project.ticker.messages.length > 0
            ? project.ticker.messages
            : layered.tickerItems.map((text, i) => ({
                id: `lt_${i}`,
                text,
              })),
      speed: Math.max(
        30,
        news?.scrollerSpeed ??
          Math.round(
            (layered.tickerSpeedPxPerSecond * width) / layered.referenceWidth,
          ),
      ),
      backgroundColor: 'transparent' as const,
      textColor: project.ticker.textColor || '#FFFFFF',
      fontSize: scaleFont(42, width, layered.referenceWidth),
    };
  }, [
      project.ticker,
      layered.tickerItems,
      layered.tickerSpeedPxPerSecond,
      layered.referenceWidth,
      width,
      news?.scrollerText,
      news?.scrollerSpeed,
    ],
  );

  const bottomBannerRect = layered.bottomBanner
    ? absRect(layered.bottomBanner.rect, width, height)
    : null;

  return (
    <View
      style={[
        styles.canvas,
        {
          width,
          height,
          backgroundColor: layered.backgroundColor,
        },
        style,
      ]}>
      {/* Background — low priority, muted, continuous loop */}
      {bgSource ? (
        layered.backgroundIsVideo ? (
          <Video
            ref={bgRef}
            source={bgSource}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            paused={false}
            muted
            repeat
            controls={false}
            progressUpdateInterval={1000}
            {...SAFE_VIDEO_PROPS}
            onLoad={meta => {
              bgReadyRef.current = true;
              if (meta.duration > 0) {
                onBackgroundDuration?.(meta.duration);
              }
            }}
          />
        ) : (
          <Image
            source={bgSource}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        )
      ) : null}

      {/* Video slots — native playback, seek only on seekToken */}
      {layered.videoSlots.map((slot, index) => {
        const rect = absRect(slot.rect, width, height);
        const {clip, clips} = slotClipAt(
          project,
          index,
          previewTime,
          photoTime,
        );
        const seekPos = locateClip(clips, photoTime, seekTime);
        const media = clip ? clipToVideoAsset(clip) : slotVideo(project, index);
        const placeholder = getLayeredAsset(layered.id, slot.placeholderAsset);
        const radius = (slot.radius * width) / layered.referenceWidth;
        const frameW = (slot.frameWidth * width) / layered.referenceWidth;
        const slotActive =
          interactive &&
          selectedSection === 'video' &&
          activeSlot === index;

        return (
          <SelectableRegion
            key={slot.id}
            active={slotActive}
            accessibilityLabel={slot.placeholderLabel}
            onPress={
              interactive
                ? () => onSectionPress?.({section: 'video', slot: index})
                : undefined
            }
            style={[
              rect,
              {
                borderRadius: radius,
                borderWidth: frameW,
                borderColor: slot.frameColor,
                overflow: 'hidden',
                backgroundColor: '#111',
              },
            ]}>
            {clip?.type === 'photo' ? (
              <Image
                source={{uri: clip.uri}}
                style={styles.fill}
                resizeMode={
                  project.videoPlacement.fitMode === 'fit' ? 'contain' : 'cover'
                }
              />
            ) : media?.uri ? (
              <LayeredSlotVideo
                media={media}
                playing={playing}
                muted={muted || (index === 0 ? clipVolume : bytesVolume) <= 0}
                volume={index === 0 ? clipVolume : bytesVolume}
                fitMode={project.videoPlacement.fitMode}
                repeat={clips.length <= 1}
                seekToken={seekToken}
                seekTime={seekPos?.localTime ?? seekTime}
              />
            ) : placeholder ? (
              <Image
                source={placeholder}
                style={styles.fill}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.placeholder}>
                <Text style={styles.placeholderText}>
                  {slot.placeholderLabel}
                </Text>
              </View>
            )}
            {!media?.uri && interactive ? (
              <View pointerEvents="none" style={styles.tapHint}>
                <Text style={styles.tapHintText}>Tap to add</Text>
              </View>
            ) : null}
          </SelectableRegion>
        );
      })}

      {layered.topBanner && topBanner ? (
        <Image
          source={topBanner}
          pointerEvents="none"
          style={[
            styles.absolute,
            absRect(layered.topBanner.rect, width, height),
          ]}
          resizeMode="stretch"
        />
      ) : null}

      {project.graphics.showBreakingBanner !== false &&
      news?.showTopLabel !== false ? (
        <SelectableRegion
          active={interactive && selectedSection === 'headline'}
          accessibilityLabel="Breaking label"
          onPress={
            interactive
              ? () => onSectionPress?.({section: 'headline'})
              : undefined
          }
          style={absRect(layered.breakingLabel.rect, width, height)}>
          <TextBlock
            region={layered.breakingLabel}
            text={
              news?.labelLeft?.trim() ||
              project.graphics.breakingText?.trim() ||
              layered.breakingLabel.defaultText
            }
            width={width}
            height={height}
            refW={layered.referenceWidth}
            fill
          />
        </SelectableRegion>
      ) : null}

      {project.headlines.main.visible ? (
        <SelectableRegion
          active={interactive && selectedSection === 'headline'}
          accessibilityLabel="Main headline"
          onPress={
            interactive
              ? () => onSectionPress?.({section: 'headline'})
              : undefined
          }
          style={absRect(layered.mainHeadline.rect, width, height)}>
          <HeadlineBarText
            index={headlineIndex}
            text={headlineLines[headlineIndex % headlineLines.length]}
            width={absRect(layered.mainHeadline.rect, width, height).width}
            height={absRect(layered.mainHeadline.rect, width, height).height}
            color={project.headlines.main.color || '#FFFFFF'}
            fontWeight="800"
            animate={playing}
            motion={headlineMotion}
            backgroundColor="transparent"
          />
        </SelectableRegion>
      ) : null}

      {project.logo.visible ? (
        <SelectableRegion
          active={interactive && selectedSection === 'logo'}
          accessibilityLabel="Channel logo"
          onPress={
            interactive ? () => onSectionPress?.({section: 'logo'}) : undefined
          }
          style={{
            left: logoRect.left + (logoUri ? project.logo.offsetX : 0),
            top: logoRect.top + (logoUri ? project.logo.offsetY : 0),
            width: logoUri
              ? Math.max(logoRect.width, project.logo.width)
              : logoRect.width,
            height: logoUri
              ? Math.max(logoRect.height, project.logo.height)
              : logoRect.height,
          }}>
          {logoUri ? (
            <Image
              source={{uri: logoUri}}
              style={styles.fill}
              resizeMode="contain"
            />
          ) : defaultLogo ? (
            <Image
              source={defaultLogo}
              style={styles.fill}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.logoPlaceholder}>
              <Text style={styles.placeholderText}>LOGO</Text>
            </View>
          )}
        </SelectableRegion>
      ) : interactive ? (
        <SelectableRegion
          active={selectedSection === 'logo'}
          accessibilityLabel="Channel logo"
          onPress={() => onSectionPress?.({section: 'logo'})}
          style={logoRect}>
          <View style={styles.logoPlaceholder}>
            <Text style={styles.placeholderText}>LOGO</Text>
          </View>
        </SelectableRegion>
      ) : null}

      {layered.bottomBanner && bottomBanner ? (
        <Image
          source={bottomBanner}
          pointerEvents="none"
          style={[styles.absolute, bottomBannerRect!]}
          resizeMode="stretch"
        />
      ) : null}

      <SelectableRegion
        active={interactive && selectedSection === 'ticker'}
        accessibilityLabel="Ticker label"
        onPress={
          interactive ? () => onSectionPress?.({section: 'ticker'}) : undefined
        }
        style={absRect(layered.tickerLabel.rect, width, height)}>
        <TextBlock
          region={layered.tickerLabel}
          text={
            news?.labelRight?.trim() ||
            project.headlines.secondary.text?.trim() ||
            layered.tickerLabel.defaultText
          }
          width={width}
          height={height}
          refW={layered.referenceWidth}
          fill
        />
      </SelectableRegion>

      {project.ticker.visible &&
      news?.scrollerEnabled !== false &&
      bottomBannerRect ? (
        <SelectableRegion
          active={interactive && selectedSection === 'ticker'}
          accessibilityLabel="News ticker"
          onPress={
            interactive ? () => onSectionPress?.({section: 'ticker'}) : undefined
          }
          style={{
            left:
              absRect(
                layered.tickerTexts[0]?.rect ?? layered.bottomBanner!.rect,
                width,
                height,
              ).left,
            top: bottomBannerRect.top,
            width: bottomBannerRect.width * 0.78,
            height: bottomBannerRect.height,
            marginLeft: bottomBannerRect.width * 0.18,
            justifyContent: 'center',
            overflow: 'hidden',
          }}>
          <ScrollingTicker
            config={tickerConfig}
            height={bottomBannerRect.height * 0.7}
            playing={playing}
          />
        </SelectableRegion>
      ) : null}

      {splitNewsLines(news?.sideHeadlines ?? '').length > 0 ? (
        <View pointerEvents="none" style={[styles.sideBox, {top: height * 0.26}]}>
          {splitNewsLines(news?.sideHeadlines ?? '')
            .slice(0, 5)
            .map(line => (
              <Text key={line} numberOfLines={1} style={styles.sideLine}>
                {line}
              </Text>
            ))}
        </View>
      ) : null}

      {news?.locationEnabled && news.locationText ? (
        <View pointerEvents="none" style={styles.locationBadge}>
          <Text style={styles.locationText} numberOfLines={1}>
            {news.locationText}
          </Text>
        </View>
      ) : null}

      {news?.reporterEnabled &&
      reporterVisibleAt(news.reporterWhen, previewTime) ? (
        <ReporterCard
          news={news}
          canvasW={width}
          canvasH={height}
          interactive={!!onNewsChange}
          onMove={(reporterOffsetX, reporterOffsetY) =>
            onNewsChange?.({reporterOffsetX, reporterOffsetY})
          }
        />
      ) : null}
    </View>
  );
}

function TextBlock({
  region,
  text,
  width,
  height,
  refW,
  overrideColor,
  fill,
}: {
  region: NormalizedLayeredTemplate['breakingLabel'];
  text: string;
  width: number;
  height: number;
  refW: number;
  overrideColor?: string;
  fill?: boolean;
}) {
  const rect = absRect(region.rect, width, height);
  const fontSize = scaleFont(region.style.fontSize, width, refW);
  return (
    <View
      style={[
        fill ? styles.fill : styles.absolute,
        fill ? null : rect,
        {
          justifyContent:
            region.style.verticalAlign === 'center' ? 'center' : 'flex-start',
          paddingHorizontal: 4,
        },
      ]}
      pointerEvents="none">
      <Text
        numberOfLines={region.style.maxLines ?? 3}
        style={{
          color: overrideColor || region.style.color || '#FFF',
          fontSize,
          fontWeight: '800',
          textAlign: region.style.align ?? 'left',
          lineHeight: fontSize * (region.style.lineHeight ?? 1.1),
        }}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    overflow: 'hidden',
    borderRadius: 4,
  },
  absolute: {
    position: 'absolute',
  },
  fill: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1A1A1A',
  },
  placeholderText: {
    color: '#BFC0C2',
    fontWeight: '700',
    fontSize: 14,
  },
  tapHint: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
    backgroundColor: 'rgba(6,8,12,0.18)',
  },
  tapHintText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 11,
    fontWeight: '700',
  },
  logoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  sideBox: {
    position: 'absolute',
    right: 12,
    width: '28%',
    backgroundColor: 'rgba(8,10,16,0.72)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 3,
  },
  sideLine: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  locationBadge: {
    position: 'absolute',
    left: 12,
    bottom: '22%',
    backgroundColor: '#1B6BFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    maxWidth: '42%',
  },
  locationText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
