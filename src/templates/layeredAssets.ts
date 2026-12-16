import type {ImageRequireSource} from 'react-native';

/**
 * Metro requires static require() paths. Map JSON asset filenames → bundles.
 */
export const LAYERED_TEMPLATE_ASSETS: Record<
  string,
  Record<string, ImageRequireSource>
> = {
  bharat_news_split_screen_001: {
    'background.mp4': require('../assets/templates/bharat_news_split_screen_001/background.mp4'),
    'top_banner.png': require('../assets/templates/bharat_news_split_screen_001/top_banner.png'),
    'bottom_banner.png': require('../assets/templates/bharat_news_split_screen_001/bottom_banner.png'),
    'channel_logo.png': require('../assets/templates/bharat_news_split_screen_001/channel_logo.png'),
    'video_slot_1_placeholder.png': require(
      '../assets/templates/bharat_news_split_screen_001/video_slot_1_placeholder.png',
    ),
    'video_slot_2_placeholder.png': require(
      '../assets/templates/bharat_news_split_screen_001/video_slot_2_placeholder.png',
    ),
  },
};

export function getLayeredAsset(
  templateId: string,
  filename: string | undefined | null,
): ImageRequireSource | undefined {
  if (!filename) {
    return undefined;
  }
  const key = filename.replace(/^assets\//, '');
  return LAYERED_TEMPLATE_ASSETS[templateId]?.[key];
}
