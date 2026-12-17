import type {RectLayout} from '../types';

export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayeredTextStyle {
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number | string;
  color?: string;
  align?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'center' | 'bottom';
  lineHeight?: number;
  maxLines?: number;
  autoFit?: boolean;
  fill?: string;
  radius?: number;
}

export interface LayeredLayerBase {
  id: string;
  type: string;
  name?: string;
  zIndex?: number;
  editable?: boolean;
  rect?: PixelRect;
  asset?: string;
  defaultAsset?: string;
  chromeAsset?: string;
  placeholderAsset?: string;
  defaultText?: string;
  fit?: string;
  style?: LayeredTextStyle & Record<string, unknown>;
  children?: LayeredLayerBase[];
  frame?: {enabled?: boolean; color?: string; width?: number};
  mask?: {type?: string; radius?: number};
  placeholder?: {label?: string; color?: string};
}

export interface LayeredTemplateSpec {
  schemaVersion: string;
  templateId: string;
  templateName: string;
  description: string;
  canvas: {
    width: number;
    height: number;
    fps?: number;
    backgroundColor?: string;
    fitMode?: string;
  };
  coordinateSystem: {
    origin: string;
    units: string;
    referenceImageSize: {width: number; height: number};
    scaleToCanvas?: {x: number; y: number};
  };
  layers: LayeredLayerBase[];
  editableFields?: Array<{layerId: string; field: string; label: string}>;
  motionConfig?: {
    enabled?: boolean;
    headlineRotation?: {
      enabled?: boolean;
      defaultLines?: string[];
      displayDurationSeconds?: number;
    };
    tickerAnimation?: {
      enabled?: boolean;
      speedPxPerSecond?: number;
      defaultItems?: string[];
    };
  };
  bundledAssets?: Record<string, string>;
}

export interface NormalizedSlot {
  id: string;
  name: string;
  rect: RectLayout;
  radius: number;
  frameWidth: number;
  frameColor: string;
  placeholderAsset?: string;
  placeholderLabel: string;
}

export interface NormalizedChrome {
  id: string;
  rect: RectLayout;
  asset?: string;
}

export interface NormalizedTextRegion {
  id: string;
  rect: RectLayout;
  defaultText: string;
  style: LayeredTextStyle;
}

export interface NormalizedLayeredTemplate {
  id: string;
  name: string;
  description: string;
  canvasAspectRatio: number;
  referenceWidth: number;
  referenceHeight: number;
  backgroundColor: string;
  backgroundAsset?: string;
  backgroundIsVideo: boolean;
  topBanner?: NormalizedChrome;
  bottomBanner?: NormalizedChrome;
  logo: {
    rect: RectLayout;
    defaultAsset?: string;
  };
  videoSlots: NormalizedSlot[];
  breakingLabel: NormalizedTextRegion;
  mainHeadline: NormalizedTextRegion;
  tickerLabel: NormalizedTextRegion;
  tickerTexts: NormalizedTextRegion[];
  headlineLines: string[];
  tickerItems: string[];
  tickerSpeedPxPerSecond: number;
}
