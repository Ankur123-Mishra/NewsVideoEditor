import type {NewsTemplate} from '../types';
import {
  defaultBackground,
  defaultGraphics,
  defaultHeadlines,
  defaultLogo,
  defaultTicker,
} from './defaults';
import {BHARAT_LAYERED} from './layeredTemplate';

/**
 * Layout values are normalized 0–1 relative to the canvas.
 * Canvas aspect is 16:9 for broadcast-style export.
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
  {
    id: 'breaking_news',
    name: 'Breaking News',
    description: 'Red banner, bold headlines, classic Indian TV breaking look.',
    previewColor: '#8B1020',
    accentColor: '#E11D2E',
    layout: {
      canvasAspectRatio: 16 / 9,
      videoArea: {x: 0.04, y: 0.14, width: 0.92, height: 0.58},
      logoArea: {x: 0.78, y: 0.03, width: 0.16, height: 0.1},
      breakingBannerArea: {x: 0.04, y: 0.03, width: 0.52, height: 0.09},
      liveIndicatorArea: {x: 0.58, y: 0.04, width: 0.16, height: 0.07},
      locationArea: {x: 0.04, y: 0.72, width: 0.28, height: 0.05},
      headlineArea: {x: 0.04, y: 0.78, width: 0.92, height: 0.1},
      secondaryHeadlineArea: {x: 0.04, y: 0.72, width: 0.92, height: 0.05},
      tickerArea: {x: 0, y: 0.9, width: 1, height: 0.1},
    },
    defaults: {
      headlines: defaultHeadlines(),
      ticker: defaultTicker({
        backgroundColor: '#7F1D1D',
      }),
      graphics: defaultGraphics({
        showBreakingBanner: true,
        showLiveIndicator: false,
        bannerBackgroundColor: '#E11D2E',
      }),
      background: defaultBackground({
        framePrimary: '#1A0508',
        frameSecondary: '#3B0A12',
        frameAccent: '#E11D2E',
        headlineBackground: '#C8102E',
        tickerBackground: '#7F1D1D',
      }),
      logo: defaultLogo(),
    },
  },
  {
    id: 'standard_news',
    name: 'Standard News',
    description: 'Clean blue & white studio frame with large video area.',
    previewColor: '#123A7A',
    accentColor: '#1B6BFF',
    layout: {
      canvasAspectRatio: 16 / 9,
      videoArea: {x: 0.03, y: 0.08, width: 0.94, height: 0.62},
      logoArea: {x: 0.04, y: 0.02, width: 0.14, height: 0.09},
      breakingBannerArea: {x: 0.2, y: 0.02, width: 0.4, height: 0.07},
      liveIndicatorArea: {x: 0.82, y: 0.02, width: 0.14, height: 0.07},
      locationArea: {x: 0.03, y: 0.71, width: 0.25, height: 0.05},
      headlineArea: {x: 0.03, y: 0.77, width: 0.94, height: 0.1},
      secondaryHeadlineArea: {x: 0.3, y: 0.71, width: 0.67, height: 0.05},
      tickerArea: {x: 0, y: 0.89, width: 1, height: 0.11},
    },
    defaults: {
      headlines: defaultHeadlines({
        main: {
          text: 'आज की बड़ी खबर',
          fontSize: 18,
          fontFamily: 'System',
          color: '#0B1220',
          backgroundColor: '#FFFFFF',
          align: 'left',
          visible: true,
        },
      }),
      ticker: defaultTicker({
        backgroundColor: '#0F274F',
        textColor: '#FFFFFF',
      }),
      graphics: defaultGraphics({
        showBreakingBanner: false,
        showLiveIndicator: false,
        bannerBackgroundColor: '#1B6BFF',
      }),
      background: defaultBackground({
        framePrimary: '#0B1C3A',
        frameSecondary: '#15315F',
        frameAccent: '#1B6BFF',
        headlineBackground: '#FFFFFF',
        tickerBackground: '#0F274F',
      }),
      logo: defaultLogo(),
    },
  },
  {
    id: 'special_report',
    name: 'Special Report',
    description: 'Dark blue & red investigative package with info strips.',
    previewColor: '#0D1B3A',
    accentColor: '#F04343',
    layout: {
      canvasAspectRatio: 16 / 9,
      videoArea: {x: 0.05, y: 0.16, width: 0.9, height: 0.52},
      logoArea: {x: 0.8, y: 0.03, width: 0.14, height: 0.1},
      breakingBannerArea: {x: 0.05, y: 0.03, width: 0.48, height: 0.1},
      liveIndicatorArea: {x: 0.56, y: 0.04, width: 0.18, height: 0.08},
      locationArea: {x: 0.05, y: 0.69, width: 0.3, height: 0.05},
      headlineArea: {x: 0.05, y: 0.75, width: 0.9, height: 0.1},
      secondaryHeadlineArea: {x: 0.05, y: 0.69, width: 0.9, height: 0.05},
      tickerArea: {x: 0, y: 0.88, width: 1, height: 0.12},
    },
    defaults: {
      headlines: defaultHeadlines({
        main: {
          text: 'SPECIAL REPORT: गहराई से विश्लेषण',
          fontSize: 17,
          fontFamily: 'System',
          color: '#FFFFFF',
          backgroundColor: '#13294B',
          align: 'left',
          visible: true,
        },
        secondary: {
          text: 'विशेष रिपोर्ट',
          fontSize: 12,
          fontFamily: 'System',
          color: '#F5C518',
          backgroundColor: 'rgba(0,0,0,0.4)',
          align: 'left',
          visible: true,
        },
      }),
      ticker: defaultTicker({
        backgroundColor: '#0A162B',
        messages: [
          {id: 't1', text: 'SPECIAL REPORT'},
          {id: 't2', text: 'जांच में सामने आई नई जानकारी'},
          {id: 't3', text: 'विशेषज्ञों की राय'},
          {id: 't4', text: 'आगे क्या होगा?'},
        ],
      }),
      graphics: defaultGraphics({
        showBreakingBanner: true,
        breakingText: 'SPECIAL REPORT',
        bannerBackgroundColor: '#1E3A8A',
        showLiveIndicator: false,
      }),
      background: defaultBackground({
        framePrimary: '#070F1F',
        frameSecondary: '#13294B',
        frameAccent: '#F04343',
        headlineBackground: '#13294B',
        tickerBackground: '#0A162B',
      }),
      logo: defaultLogo(),
    },
  },
  {
    id: 'live_news',
    name: 'Live News',
    description: 'LIVE badge, red-yellow broadcast graphics, urgent ticker.',
    previewColor: '#5C0A0A',
    accentColor: '#F5C518',
    layout: {
      canvasAspectRatio: 16 / 9,
      videoArea: {x: 0.04, y: 0.12, width: 0.92, height: 0.58},
      logoArea: {x: 0.04, y: 0.02, width: 0.14, height: 0.09},
      breakingBannerArea: {x: 0.22, y: 0.02, width: 0.42, height: 0.08},
      liveIndicatorArea: {x: 0.78, y: 0.02, width: 0.16, height: 0.08},
      locationArea: {x: 0.04, y: 0.71, width: 0.28, height: 0.05},
      headlineArea: {x: 0.04, y: 0.77, width: 0.92, height: 0.1},
      secondaryHeadlineArea: {x: 0.04, y: 0.71, width: 0.92, height: 0.05},
      tickerArea: {x: 0, y: 0.89, width: 1, height: 0.11},
    },
    defaults: {
      headlines: defaultHeadlines({
        main: {
          text: 'लाइव अपडेट: घटनास्थल से ताज़ा जानकारी',
          fontSize: 17,
          fontFamily: 'System',
          color: '#111827',
          backgroundColor: '#F5C518',
          align: 'left',
          visible: true,
        },
      }),
      ticker: defaultTicker({
        backgroundColor: '#111827',
        textColor: '#F5C518',
        speed: 75,
        messages: [
          {id: 't1', text: 'LIVE'},
          {id: 't2', text: 'घटनास्थल से लगातार कवरेज'},
          {id: 't3', text: 'आधिकारिक बयान का इंतज़ार'},
          {id: 't4', text: 'अपडेट के लिए जुड़े रहें'},
        ],
      }),
      graphics: defaultGraphics({
        showBreakingBanner: true,
        breakingText: 'LIVE UPDATE',
        bannerBackgroundColor: '#E11D2E',
        showLiveIndicator: true,
        liveText: 'LIVE',
      }),
      background: defaultBackground({
        framePrimary: '#1A0808',
        frameSecondary: '#3F1010',
        frameAccent: '#F5C518',
        headlineBackground: '#F5C518',
        tickerBackground: '#111827',
      }),
      logo: defaultLogo(),
    },
  },
];

export function getTemplateById(id: string): NewsTemplate | undefined {
  return NEWS_TEMPLATES.find(template => template.id === id);
}

export function getAllTemplates(): NewsTemplate[] {
  return NEWS_TEMPLATES;
}
