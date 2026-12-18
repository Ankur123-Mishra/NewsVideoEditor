import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {DEFAULT_FRAME_ID} from '../../frames/frames';
import {isKnownTemplateId} from '../../templates';
import {createId} from '../../utils/id';
import type {
  FrameAspect,
  FrameClip,
  FrameEditorState,
  FrameId,
  HeadlineItem,
  HeadlinePosition,
  PictureSettings,
  StudioAudioSettings,
  StudioKind,
  StudioNewsExtras,
  StudioSection,
  TemplateId,
  TransitionId,
} from '../../types';

export const DEFAULT_PICTURE: PictureSettings = {
  brightness: 1,
  contrast: 1,
  color: 1,
  photoTime: 2,
};

export const DEFAULT_AUDIO: StudioAudioSettings = {
  musicUri: null,
  musicName: '',
  musicVolume: 0.3,
  attachedUri: null,
  attachedName: '',
  attachedSource: null,
  attachedVolume: 1,
  gfxEnabled: true,
  gfxVolume: 0.8,
  clipsVolume: 1,
  bytesVolume: 1,
  anchorsVolume: 1,
};

export const DEFAULT_NEWS: StudioNewsExtras = {
  headlineMotion: 'slide',
  sideHeadlines: '',
  locationEnabled: false,
  locationText: '',
  reporterEnabled: false,
  reporterName: '',
  reporterPlace: '',
  reporterPhotoUri: null,
  reporterDesign: 'tv_band',
  reporterSize: 100,
  reporterWhere: 'middle_left',
  reporterWhen: 'first_8',
  reporterOffsetX: 0,
  reporterOffsetY: 0,
  scrollerEnabled: true,
  scrollerSpeed: 60,
  scrollerText: '',
  labelLeft: '',
  labelRight: '',
  showTopLabel: true,
};

export const initialFrameEditorState: FrameEditorState = {
  frameId: DEFAULT_FRAME_ID,
  aspect: '16:9',
  activeSlot: 0,
  clipsBySlot: {},
  transition: 'cut',
  picture: DEFAULT_PICTURE,
  headlines: {top: [], bottom: []},
  headlineSeconds: 4,
  studioKind: 'videoFrame',
  templateId: null,
  selectedSection: 'video',
  audio: DEFAULT_AUDIO,
  news: DEFAULT_NEWS,
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, Math.round(value * 10) / 10));
}

function linesToHeadlines(lines: string[], previous: HeadlineItem[]): HeadlineItem[] {
  return lines
    .map(line => line.trim())
    .filter(Boolean)
    .map((text, i) => ({
      id: previous[i]?.id ?? createId('hl'),
      text,
    }));
}

const frameEditorSlice = createSlice({
  name: 'frameEditor',
  initialState: initialFrameEditorState,
  reducers: {
    hydrateFrameEditor(_state, action: PayloadAction<Partial<FrameEditorState>>) {
      const payload = action.payload ?? initialFrameEditorState;
      const clipsBySlot =
        payload.clipsBySlot && typeof payload.clipsBySlot === 'object'
          ? payload.clipsBySlot
          : {};
      const requestedTemplateId =
        payload.templateId ?? initialFrameEditorState.templateId;
      const knownTemplateId = isKnownTemplateId(requestedTemplateId)
        ? requestedTemplateId
        : null;
      const requestedKind =
        payload.studioKind ?? initialFrameEditorState.studioKind;
      return {
        ...initialFrameEditorState,
        ...payload,
        clipsBySlot,
        picture: {...DEFAULT_PICTURE, ...(payload.picture ?? {})},
        headlines: {
          ...initialFrameEditorState.headlines,
          ...(payload.headlines ?? {}),
        },
        studioKind:
          requestedKind === 'template' && !knownTemplateId
            ? 'videoFrame'
            : requestedKind,
        templateId: knownTemplateId,
        selectedSection:
          payload.selectedSection ?? initialFrameEditorState.selectedSection,
        audio: {...DEFAULT_AUDIO, ...(payload.audio ?? {})},
        news: {...DEFAULT_NEWS, ...(payload.news ?? {})},
      };
    },
    setFrame(state, action: PayloadAction<FrameId>) {
      state.studioKind = 'videoFrame';
      state.templateId = null;
      state.frameId = action.payload;
      state.activeSlot = 0;
      state.selectedSection = 'video';
    },
    setStudioTemplate(state, action: PayloadAction<TemplateId>) {
      state.studioKind = 'template';
      state.templateId = action.payload;
      state.activeSlot = 0;
      state.selectedSection = 'video';
    },
    setSelectedSection(state, action: PayloadAction<StudioSection>) {
      state.selectedSection = action.payload;
    },
    setStudioKind(state, action: PayloadAction<StudioKind>) {
      state.studioKind = action.payload;
    },
    setAspect(state, action: PayloadAction<FrameAspect>) {
      state.aspect = action.payload;
    },
    setActiveSlot(state, action: PayloadAction<number>) {
      state.activeSlot = action.payload;
    },
    addClips(
      state,
      action: PayloadAction<{slot: number; clips: FrameClip[]}>,
    ) {
      const key = String(action.payload.slot);
      state.clipsBySlot[key] = [
        ...(state.clipsBySlot[key] ?? []),
        ...action.payload.clips,
      ];
    },
    removeClip(state, action: PayloadAction<{slot: number; clipId: string}>) {
      const key = String(action.payload.slot);
      state.clipsBySlot[key] = (state.clipsBySlot[key] ?? []).filter(
        c => c.id !== action.payload.clipId,
      );
    },
    moveClip(
      state,
      action: PayloadAction<{slot: number; clipId: string; direction: -1 | 1}>,
    ) {
      const list = state.clipsBySlot[String(action.payload.slot)];
      if (!list) {
        return;
      }
      const from = list.findIndex(c => c.id === action.payload.clipId);
      const to = from + action.payload.direction;
      if (from < 0 || to < 0 || to >= list.length) {
        return;
      }
      const [item] = list.splice(from, 1);
      list.splice(to, 0, item);
    },
    clearSlot(state, action: PayloadAction<number>) {
      state.clipsBySlot[String(action.payload)] = [];
    },
    updateClipPreview(
      state,
      action: PayloadAction<{
        clipId: string;
        previewUri?: string;
        previewPoster?: string;
      }>,
    ) {
      for (const key of Object.keys(state.clipsBySlot)) {
        const clip = state.clipsBySlot[key]?.find(
          c => c.id === action.payload.clipId,
        );
        if (!clip) {
          continue;
        }
        if (action.payload.previewUri) {
          clip.previewUri = action.payload.previewUri;
        }
        if (action.payload.previewPoster) {
          clip.previewPoster = action.payload.previewPoster;
        }
        return;
      }
    },
    toggleClipMute(state, action: PayloadAction<{clipId: string}>) {
      for (const key of Object.keys(state.clipsBySlot)) {
        const clip = state.clipsBySlot[key]?.find(
          c => c.id === action.payload.clipId,
        );
        if (clip) {
          clip.muted = !clip.muted;
          return;
        }
      }
    },
    updateClipDuration(
      state,
      action: PayloadAction<{clipId: string; duration: number}>,
    ) {
      const duration = action.payload.duration;
      if (!(duration > 0)) {
        return;
      }
      for (const key of Object.keys(state.clipsBySlot)) {
        const clip = state.clipsBySlot[key]?.find(
          c => c.id === action.payload.clipId,
        );
        if (clip && (!(clip.duration > 0) || Math.abs(clip.duration - duration) > 0.35)) {
          clip.duration = duration;
          return;
        }
      }
    },
    setTransition(state, action: PayloadAction<TransitionId>) {
      state.transition = action.payload;
    },
    setPicture(state, action: PayloadAction<Partial<PictureSettings>>) {
      state.picture = {...state.picture, ...action.payload};
    },
    resetPictureColor(state) {
      state.picture.brightness = DEFAULT_PICTURE.brightness;
      state.picture.contrast = DEFAULT_PICTURE.contrast;
      state.picture.color = DEFAULT_PICTURE.color;
    },
    addHeadline(
      state,
      action: PayloadAction<{position: HeadlinePosition; id: string}>,
    ) {
      state.headlines[action.payload.position].push({
        id: action.payload.id,
        text: '',
      });
    },
    updateHeadline(
      state,
      action: PayloadAction<{
        position: HeadlinePosition;
        id: string;
        text: string;
      }>,
    ) {
      const item = state.headlines[action.payload.position].find(
        h => h.id === action.payload.id,
      );
      if (item) {
        item.text = action.payload.text;
      }
    },
    removeHeadline(
      state,
      action: PayloadAction<{position: HeadlinePosition; id: string}>,
    ) {
      state.headlines[action.payload.position] = state.headlines[
        action.payload.position
      ].filter(h => h.id !== action.payload.id);
    },
    setHeadlineSeconds(state, action: PayloadAction<number>) {
      state.headlineSeconds = Math.min(15, Math.max(2, action.payload));
    },
    setHeadlineLines(
      state,
      action: PayloadAction<{position: HeadlinePosition; text: string}>,
    ) {
      const lines = action.payload.text.split('\n');
      state.headlines[action.payload.position] = linesToHeadlines(
        lines,
        state.headlines[action.payload.position],
      );
    },
    setAudio(state, action: PayloadAction<Partial<StudioAudioSettings>>) {
      const next = {...state.audio, ...action.payload};
      next.musicVolume = clamp01(next.musicVolume);
      next.attachedVolume = clamp01(next.attachedVolume);
      next.gfxVolume = clamp01(next.gfxVolume);
      next.clipsVolume = clamp01(next.clipsVolume);
      next.bytesVolume = clamp01(next.bytesVolume);
      next.anchorsVolume = clamp01(next.anchorsVolume);
      state.audio = next;
    },
    setNews(state, action: PayloadAction<Partial<StudioNewsExtras>>) {
      const next = {...DEFAULT_NEWS, ...state.news, ...action.payload};
      next.scrollerSpeed = Math.min(140, Math.max(20, next.scrollerSpeed));
      next.reporterSize = Math.min(160, Math.max(60, next.reporterSize || 100));
      next.reporterOffsetX = Math.min(0.6, Math.max(-0.6, next.reporterOffsetX || 0));
      next.reporterOffsetY = Math.min(0.6, Math.max(-0.6, next.reporterOffsetY || 0));
      state.news = next;
    },
    resetFrameEditor() {
      return initialFrameEditorState;
    },
  },
});

export const {
  hydrateFrameEditor,
  setFrame,
  setStudioTemplate,
  setSelectedSection,
  setStudioKind,
  setAspect,
  setActiveSlot,
  addClips,
  removeClip,
  moveClip,
  clearSlot,
  updateClipDuration,
  updateClipPreview,
  toggleClipMute,
  setTransition,
  setPicture,
  resetPictureColor,
  addHeadline,
  updateHeadline,
  removeHeadline,
  setHeadlineSeconds,
  setHeadlineLines,
  setAudio,
  setNews,
  resetFrameEditor,
} = frameEditorSlice.actions;

export default frameEditorSlice.reducer;
