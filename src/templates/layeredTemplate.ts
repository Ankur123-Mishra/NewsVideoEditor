import type {RectLayout} from '../types';
import type {
  LayeredLayerBase,
  LayeredTemplateSpec,
  NormalizedLayeredTemplate,
  NormalizedTextRegion,
  PixelRect,
} from './layeredTypes';
import rawSpec from './layouts/bharat_news_split_screen_001.json';

export type {NormalizedLayeredTemplate} from './layeredTypes';

function toNorm(
  rect: PixelRect,
  refW: number,
  refH: number,
): RectLayout {
  return {
    x: rect.x / refW,
    y: rect.y / refH,
    width: rect.width / refW,
    height: rect.height / refH,
  };
}

function findLayer(
  layers: LayeredLayerBase[],
  id: string,
): LayeredLayerBase | undefined {
  for (const layer of layers) {
    if (layer.id === id) {
      return layer;
    }
    if (layer.children) {
      const child = findLayer(layer.children, id);
      if (child) {
        return child;
      }
    }
  }
  return undefined;
}

function textRegion(
  layer: LayeredLayerBase | undefined,
  refW: number,
  refH: number,
  fallbackText: string,
): NormalizedTextRegion {
  const rect = layer?.rect ?? {x: 0, y: 0, width: 100, height: 40};
  return {
    id: layer?.id ?? 'unknown',
    rect: toNorm(rect, refW, refH),
    defaultText: layer?.defaultText ?? fallbackText,
    style: layer?.style ?? {},
  };
}

export function normalizeLayeredSpec(
  spec: LayeredTemplateSpec,
): NormalizedLayeredTemplate {
  const refW = spec.coordinateSystem.referenceImageSize.width;
  const refH = spec.coordinateSystem.referenceImageSize.height;
  const layers = spec.layers;

  const background = findLayer(layers, 'background');
  const topPanel = findLayer(layers, 'top_headline_panel');
  const bottomTicker = findLayer(layers, 'bottom_ticker');
  const logo = findLayer(layers, 'channel_logo');
  const slot1 = findLayer(layers, 'video_slot_1');
  const slot2 = findLayer(layers, 'video_slot_2');

  const videoSlots = [slot1, slot2]
    .filter((s): s is LayeredLayerBase => !!s && !!s.rect)
    .map(slot => ({
      id: slot.id,
      name: slot.name ?? slot.id,
      rect: toNorm(slot.rect!, refW, refH),
      radius: slot.mask?.radius ?? 12,
      frameWidth: slot.frame?.enabled ? slot.frame.width ?? 4 : 0,
      frameColor: slot.frame?.color ?? '#FFFFFF',
      placeholderAsset: slot.placeholderAsset,
      placeholderLabel: slot.placeholder?.label ?? slot.name ?? 'VIDEO',
    }));

  const headlineLines =
    spec.motionConfig?.headlineRotation?.defaultLines?.filter(Boolean) ??
    [findLayer(layers, 'main_headline')?.defaultText].filter(
      (t): t is string => !!t,
    );

  const tickerItems =
    spec.motionConfig?.tickerAnimation?.defaultItems?.filter(Boolean) ??
    [
      findLayer(layers, 'ticker_text_1')?.defaultText,
      findLayer(layers, 'ticker_text_2')?.defaultText,
    ].filter((t): t is string => !!t);

  return {
    id: spec.templateId,
    name: spec.templateName,
    description: spec.description,
    canvasAspectRatio: spec.canvas.width / spec.canvas.height,
    referenceWidth: refW,
    referenceHeight: refH,
    backgroundColor: spec.canvas.backgroundColor ?? '#F51B20',
    backgroundAsset: background?.asset,
    backgroundIsVideo: background?.type === 'video',
    topBanner: topPanel?.rect
      ? {
          id: topPanel.id,
          rect: toNorm(topPanel.rect, refW, refH),
          asset: topPanel.chromeAsset,
        }
      : undefined,
    bottomBanner: bottomTicker?.rect
      ? {
          id: bottomTicker.id,
          rect: toNorm(bottomTicker.rect, refW, refH),
          asset: bottomTicker.chromeAsset,
        }
      : undefined,
    logo: {
      rect: logo?.rect
        ? toNorm(logo.rect, refW, refH)
        : {x: 0.8, y: 0.03, width: 0.16, height: 0.12},
      defaultAsset: logo?.defaultAsset ?? logo?.asset,
    },
    videoSlots,
    breakingLabel: textRegion(
      findLayer(layers, 'breaking_label'),
      refW,
      refH,
      'बड़ी\nखबर',
    ),
    mainHeadline: textRegion(
      findLayer(layers, 'main_headline'),
      refW,
      refH,
      'यहाँ पर मुख्य हेडलाइन लिखें',
    ),
    tickerLabel: textRegion(
      findLayer(layers, 'ticker_label'),
      refW,
      refH,
      'ताज़ा\nसमाचार',
    ),
    tickerTexts: [
      textRegion(
        findLayer(layers, 'ticker_text_1'),
        refW,
        refH,
        'यहाँ पर ब्रेकिंग न्यूज़ या अपडेट लिखें',
      ),
      textRegion(
        findLayer(layers, 'ticker_text_2'),
        refW,
        refH,
        'यहाँ पर दूसरी महत्वपूर्ण जानकारी लिखें',
      ),
    ],
    headlineLines:
      headlineLines.length > 0
        ? headlineLines
        : ['यहाँ पर मुख्य हेडलाइन लिखें'],
    tickerItems:
      tickerItems.length > 0
        ? tickerItems
        : ['यहाँ पर ब्रेकिंग न्यूज़ या अपडेट लिखें'],
    tickerSpeedPxPerSecond:
      spec.motionConfig?.tickerAnimation?.speedPxPerSecond ?? 90,
  };
}

const SPEC = rawSpec as unknown as LayeredTemplateSpec;

export const BHARAT_LAYERED = normalizeLayeredSpec(SPEC);

export function getLayeredTemplate(
  id: string,
): NormalizedLayeredTemplate | undefined {
  if (id === BHARAT_LAYERED.id) {
    return BHARAT_LAYERED;
  }
  return undefined;
}

export function isLayeredTemplateId(id: string): boolean {
  return id === BHARAT_LAYERED.id;
}
