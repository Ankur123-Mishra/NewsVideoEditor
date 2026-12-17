export type TemplateId =
  | 'breaking_news'
  | 'standard_news'
  | 'special_report'
  | 'live_news'
  | 'bharat_news_split_screen_001';

export type TextAlign = 'left' | 'center' | 'right';

export type VideoFitMode = 'fit' | 'fill' | 'crop';

export type ExportResolution = '720p' | '1080p' | 'original';

export type EditorTool =
  | 'video'
  | 'headline'
  | 'ticker'
  | 'logo'
  | 'graphics'
  | 'background'
  | 'preview';

export interface RectLayout {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextStyleConfig {
  text: string;
  fontSize: number;
  fontFamily: string;
  color: string;
  backgroundColor: string;
  align: TextAlign;
  visible: boolean;
}

export interface HeadlineConfig {
  main: TextStyleConfig;
  secondary: TextStyleConfig;
  location: TextStyleConfig;
  dateTime: TextStyleConfig;
}

export interface TickerMessage {
  id: string;
  text: string;
}

export interface TickerConfig {
  messages: TickerMessage[];
  speed: number;
  textColor: string;
  backgroundColor: string;
  fontSize: number;
  visible: boolean;
}

export interface LogoConfig {
  uri: string | null;
  localPath: string | null;
  width: number;
  height: number;
  position: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight' | 'custom';
  offsetX: number;
  offsetY: number;
  visible: boolean;
}

export interface GraphicsConfig {
  showBreakingBanner: boolean;
  breakingText: string;
  bannerBackgroundColor: string;
  bannerTextColor: string;
  showLiveIndicator: boolean;
  liveText: string;
}

export interface BackgroundConfig {
  headlineBackground: string;
  tickerBackground: string;
  framePrimary: string;
  frameSecondary: string;
  frameAccent: string;
}

export interface VideoAsset {
  uri: string;
  localPath: string;
  duration: number;
  width: number;
  height: number;
  fileName: string;
}

export interface VideoPlacement {
  fitMode: VideoFitMode;
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface TemplateLayout {
  canvasAspectRatio: number;
  videoArea: RectLayout;
  /** Extra video areas for multi-slot layered templates */
  videoAreas?: RectLayout[];
  logoArea: RectLayout;
  headlineArea: RectLayout;
  secondaryHeadlineArea: RectLayout;
  tickerArea: RectLayout;
  breakingBannerArea: RectLayout;
  liveIndicatorArea: RectLayout;
  locationArea: RectLayout;
}

export interface NewsTemplate {
  id: TemplateId;
  name: string;
  description: string;
  previewColor: string;
  accentColor: string;
  layout: TemplateLayout;
  /** classic = NewsFramePreview; layered = JSON + Figma assets */
  renderMode?: 'classic' | 'layered';
  videoSlotCount?: number;
  defaults: {
    headlines: HeadlineConfig;
    ticker: TickerConfig;
    graphics: GraphicsConfig;
    background: BackgroundConfig;
    logo: LogoConfig;
  };
}

export interface EditorProject {
  id: string;
  name: string;
  templateId: TemplateId;
  createdAt: string;
  updatedAt: string;
  video: VideoAsset | null;
  /** Per-slot media for multi-video layered templates (index 0 mirrors `video`) */
  slotVideos?: (VideoAsset | null)[];
  videoPlacement: VideoPlacement;
  logo: LogoConfig;
  headlines: HeadlineConfig;
  ticker: TickerConfig;
  graphics: GraphicsConfig;
  background: BackgroundConfig;
  thumbnailUri?: string;
  lastExportedPath?: string;
}

export interface ExportedVideoMeta {
  id: string;
  projectId: string;
  projectName: string;
  filePath: string;
  resolution: ExportResolution;
  exportedAt: string;
  thumbnailUri?: string;
}

export type RootStackParamList = {
  FrameEditor: {projectId?: string} | undefined;
  FrameExport: undefined;
  Templates: undefined;
  VideoSelection: {templateId: TemplateId; projectId?: string};
  Editor: {projectId: string};
  Projects: undefined;
  Export: {projectId: string};
  Settings: undefined;
};

/* ------------------------------------------------------------------ */
/* Frame editor (video-frame based editor)                             */
/* ------------------------------------------------------------------ */

export type FrameId = 'frame_1' | 'frame_2' | 'frame_3' | 'frame_4';

export type FrameAspect = '16:9' | '9:16';

export type TransitionId =
  | 'cut'
  | 'fade'
  | 'slide'
  | 'push_up'
  | 'zoom'
  | 'flash'
  | 'dip_black';

export interface FrameClip {
  id: string;
  uri: string;
  type: 'video' | 'photo';
  /** seconds, only meaningful for videos */
  duration: number;
  fileName: string;
  /** Downscaled file used only by the live preview (export still uses `uri`). */
  previewUri?: string;
  /** Still shown while the preview player is preparing, so the slot never blanks. */
  previewPoster?: string;
}

export interface PictureSettings {
  /** 0.5 - 1.5 (1 = original) */
  brightness: number;
  /** 0.5 - 1.5 (1 = original) */
  contrast: number;
  /** 0 - 2 (1 = original) */
  color: number;
  /** seconds a photo stays on screen */
  photoTime: number;
}

export type HeadlinePosition = 'top' | 'bottom';

export interface HeadlineItem {
  id: string;
  text: string;
}

export interface FrameHeadlines {
  top: HeadlineItem[];
  bottom: HeadlineItem[];
}

export type FrameExportQuality = '480p' | '720p' | '1080p';

/** Video-frame MP4s or JSON news templates — one Studio canvas. */
export type StudioKind = 'videoFrame' | 'template';

/** Click-select a canvas section, then edit it below the player. */
export type StudioSection =
  | 'video'
  | 'headline'
  | 'ticker'
  | 'logo'
  | 'graphics'
  | 'background';

export interface FrameEditorState {
  frameId: FrameId;
  aspect: FrameAspect;
  activeSlot: number;
  /** clips per frame slot, keyed by slot index */
  clipsBySlot: Record<string, FrameClip[]>;
  transition: TransitionId;
  picture: PictureSettings;
  /** headlines shown one after another in the frame's top / bottom bars */
  headlines: FrameHeadlines;
  /** seconds each headline stays on screen before the next one */
  headlineSeconds: number;
  studioKind: StudioKind;
  templateId: TemplateId | null;
  selectedSection: StudioSection;
}
