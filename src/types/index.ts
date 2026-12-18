export type TemplateId = 'bharat_news_split_screen_001';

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
  /** Sequential clips per template slot, same as video-frame slots */
  slotClips?: Record<string, FrameClip[]>;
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
  NewsTextEditor: {focus?: 'headline' | 'ticker' | 'scroller'} | undefined;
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
  /** When true this clip stays silent in preview and export. */
  muted?: boolean;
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

export type StudioTab = 'video' | 'audio' | 'news';

export type HeadlineMotion =
  | 'slide'
  | 'fade'
  | 'zoom'
  | 'rise'
  | 'wipe'
  | 'typewriter'
  | 'cut';

export type ReporterDesign =
  | 'tv_band'
  | 'round'
  | 'glass'
  | 'card'
  | 'press_badge'
  | 'one_line_dark'
  | 'one_line_two_colours'
  | 'one_line_white_pill'
  | 'one_line_glass'
  | 'one_line_no_box'
  | 'name_band_no_photo'
  | 'mic_pill_no_photo'
  | 'glass_no_photo'
  | 'ribbon_no_photo';

export type ReporterWhere =
  | 'middle_left'
  | 'middle_right'
  | 'top_left'
  | 'top_right';

export type ReporterWhen = 'first_8' | 'every_30' | 'always';

export type AttachedAudioSource = 'record' | 'file';

export interface StudioAudioSettings {
  musicUri: string | null;
  musicName: string;
  /** 0 - 1 */
  musicVolume: number;
  /** Voice recording or imported audio file attached to the video */
  attachedUri: string | null;
  attachedName: string;
  attachedSource: AttachedAudioSource | null;
  /** 0 - 1 */
  attachedVolume: number;
  gfxEnabled: boolean;
  /** 0 - 1 */
  gfxVolume: number;
  /** 0 - 1 */
  clipsVolume: number;
  /** 0 - 1, extra slots */
  bytesVolume: number;
  /** 0 - 1, master for clip / voice audio */
  anchorsVolume: number;
}

export interface StudioNewsExtras {
  headlineMotion: HeadlineMotion;
  /** One news on each line. Empty means the side box uses Headline. */
  sideHeadlines: string;
  locationEnabled: boolean;
  locationText: string;
  reporterEnabled: boolean;
  reporterName: string;
  reporterPlace: string;
  reporterPhotoUri: string | null;
  reporterDesign: ReporterDesign;
  /** 60 - 160, percent */
  reporterSize: number;
  reporterWhere: ReporterWhere;
  reporterWhen: ReporterWhen;
  /** Drag offset as a fraction of the canvas, added to the preset position. */
  reporterOffsetX: number;
  reporterOffsetY: number;
  scrollerEnabled: boolean;
  /** pixels-ish speed, 20 - 140 */
  scrollerSpeed: number;
  /** Bottom running news, one item on each line. */
  scrollerText: string;
  labelLeft: string;
  labelRight: string;
  showTopLabel: boolean;
}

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
  audio: StudioAudioSettings;
  news: StudioNewsExtras;
}
