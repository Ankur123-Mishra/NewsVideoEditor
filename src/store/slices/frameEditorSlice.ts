import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import {DEFAULT_FRAME_ID} from '../../frames/frames';
import type {
  FrameAspect,
  FrameClip,
  FrameEditorState,
  FrameId,
  HeadlinePosition,
  PictureSettings,
  StudioKind,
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
};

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
      return {
        ...initialFrameEditorState,
        ...payload,
        clipsBySlot,
        picture: {...DEFAULT_PICTURE, ...(payload.picture ?? {})},
        headlines: {
          ...initialFrameEditorState.headlines,
          ...(payload.headlines ?? {}),
        },
        studioKind: payload.studioKind ?? initialFrameEditorState.studioKind,
        templateId: payload.templateId ?? initialFrameEditorState.templateId,
        selectedSection:
          payload.selectedSection ?? initialFrameEditorState.selectedSection,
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
  setTransition,
  setPicture,
  resetPictureColor,
  addHeadline,
  updateHeadline,
  removeHeadline,
  setHeadlineSeconds,
  resetFrameEditor,
} = frameEditorSlice.actions;

export default frameEditorSlice.reducer;
