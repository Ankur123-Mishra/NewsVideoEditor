import type {
  BackgroundConfig,
  GraphicsConfig,
  HeadlineConfig,
  LogoConfig,
  TickerConfig,
} from '../types';

export const defaultLogo = (): LogoConfig => ({
  uri: null,
  localPath: null,
  width: 56,
  height: 56,
  position: 'topRight',
  offsetX: 0,
  offsetY: 0,
  visible: true,
});

export const defaultHeadlines = (overrides?: Partial<HeadlineConfig>): HeadlineConfig => ({
  main: {
    text: 'मुख्य समाचार शीर्षक यहाँ लिखें',
    fontSize: 18,
    fontFamily: 'System',
    color: '#FFFFFF',
    backgroundColor: '#C8102E',
    align: 'left',
    visible: true,
  },
  secondary: {
    text: 'Secondary headline / विवरण',
    fontSize: 13,
    fontFamily: 'System',
    color: '#FFFFFF',
    backgroundColor: 'rgba(0,0,0,0.55)',
    align: 'left',
    visible: true,
  },
  location: {
    text: 'नई दिल्ली',
    fontSize: 11,
    fontFamily: 'System',
    color: '#FFFFFF',
    backgroundColor: '#1B6BFF',
    align: 'left',
    visible: true,
  },
  dateTime: {
    text: new Date().toLocaleString('hi-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }),
    fontSize: 11,
    fontFamily: 'System',
    color: '#FFFFFF',
    backgroundColor: 'rgba(0,0,0,0.45)',
    align: 'right',
    visible: true,
  },
  ...overrides,
});

export const defaultTicker = (overrides?: Partial<TickerConfig>): TickerConfig => ({
  messages: [
    {id: 't1', text: 'BREAKING NEWS'},
    {id: 't2', text: 'दिल्ली में बड़ी खबर'},
    {id: 't3', text: 'सरकार ने जारी किया नया आदेश'},
    {id: 't4', text: 'मौसम विभाग का अलर्ट'},
  ],
  speed: 60,
  textColor: '#FFFFFF',
  backgroundColor: '#111827',
  fontSize: 14,
  visible: true,
  ...overrides,
});

export const defaultGraphics = (
  overrides?: Partial<GraphicsConfig>,
): GraphicsConfig => ({
  showBreakingBanner: true,
  breakingText: 'BREAKING NEWS',
  bannerBackgroundColor: '#E11D2E',
  bannerTextColor: '#FFFFFF',
  showLiveIndicator: false,
  liveText: 'LIVE',
  ...overrides,
});

export const defaultBackground = (
  overrides?: Partial<BackgroundConfig>,
): BackgroundConfig => ({
  headlineBackground: '#C8102E',
  tickerBackground: '#111827',
  framePrimary: '#0B1220',
  frameSecondary: '#1A2438',
  frameAccent: '#E11D2E',
  ...overrides,
});
