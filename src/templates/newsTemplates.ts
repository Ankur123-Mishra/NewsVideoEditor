import type {NewsTemplate, TemplateId} from '../types';
import {
  defaultBackground,
  defaultGraphics,
  defaultHeadlines,
  defaultLogo,
  defaultTicker,
} from './defaults';
import {BHARAT_LAYERED} from './layeredTemplate';

export const DEFAULT_TEMPLATE_ID = 'bharat_news_split_screen_001' as const;

/**
 * Layout values are normalized 0–1 relative to the canvas.
 * Canvas aspect is 16:9 for broadcast-style export.
 *
 * Only the Bharat News JSON layout is offered. Video-frame MP4s live in
 * `src/frames/frames.ts`.
 */
export const NEWS_TEMPLATES: NewsTemplate[] = [
  {
    id: 'bharat_news_split_screen_001',
    name: BHARAT_LAYERED.name,
    description: BHARAT_LAYERED.description,
    previewColor: '#8B1020',
    accentColor: '#F51B20',
    renderMode: 'layered',
    videoSlotCount: BHARAT_LAYERED.videoSlots.length,
    layout: {
      canvasAspectRatio: BHARAT_LAYERED.canvasAspectRatio,
      videoArea: BHARAT_LAYERED.videoSlots[0]?.rect ?? {
        x: 0.01,
        y: 0.23,
        width: 0.48,
        height: 0.54,
      },
      videoAreas: BHARAT_LAYERED.videoSlots.map(s => s.rect),
      logoArea: BHARAT_LAYERED.logo.rect,
      breakingBannerArea: BHARAT_LAYERED.breakingLabel.rect,
      liveIndicatorArea: {x: 0, y: 0, width: 0, height: 0},
      locationArea: {x: 0, y: 0, width: 0, height: 0},
      headlineArea: BHARAT_LAYERED.mainHeadline.rect,
      secondaryHeadlineArea: BHARAT_LAYERED.tickerLabel.rect,
      tickerArea: BHARAT_LAYERED.bottomBanner?.rect ?? {
        x: 0,
        y: 0.84,
        width: 1,
        height: 0.13,
      },
    },
    defaults: {
      headlines: defaultHeadlines({
        main: {
          text: BHARAT_LAYERED.headlineLines[0],
          fontSize: 18,
          fontFamily: 'System',
          color: '#FFFFFF',
          backgroundColor: 'transparent',
          align: 'left',
          visible: true,
        },
        secondary: {
          text: BHARAT_LAYERED.tickerLabel.defaultText.replace(/\n/g, ' '),
          fontSize: 13,
          fontFamily: 'System',
          color: '#111111',
          backgroundColor: 'transparent',
          align: 'center',
          visible: true,
        },
      }),
      ticker: defaultTicker({
        backgroundColor: 'transparent',
        textColor: '#FFFFFF',
        speed: 70,
        messages: BHARAT_LAYERED.tickerItems.map((text, i) => ({
          id: `bn_${i}`,
          text,
        })),
      }),
      graphics: defaultGraphics({
        showBreakingBanner: true,
        breakingText: BHARAT_LAYERED.breakingLabel.defaultText,
        bannerBackgroundColor: '#C80A0A',
        showLiveIndicator: false,
      }),
      background: defaultBackground({
        framePrimary: BHARAT_LAYERED.backgroundColor,
        frameSecondary: '#C80A0A',
        frameAccent: '#FFDF48',
        headlineBackground: 'transparent',
        tickerBackground: 'transparent',
      }),
      logo: {
        ...defaultLogo(),
        width: 120,
        height: 64,
        position: 'topRight',
      },
    },
  },
];

export function getTemplateById(id: string): NewsTemplate | undefined {
  return NEWS_TEMPLATES.find(template => template.id === id);
}

export function getAllTemplates(): NewsTemplate[] {
  return NEWS_TEMPLATES;
}

export function isKnownTemplateId(
  id: string | null | undefined,
): id is TemplateId {
  return !!id && NEWS_TEMPLATES.some(template => template.id === id);
}
