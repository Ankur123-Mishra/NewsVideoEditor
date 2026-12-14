import {createSlice, PayloadAction} from '@reduxjs/toolkit';
import type {EditorTool, ExportResolution} from '../../types';

export interface EditorUiState {
  activeTool: EditorTool;
  isPlaying: boolean;
  exportResolution: ExportResolution;
  exportProgress: number;
  isExporting: boolean;
  exportError: string | null;
}

const initialState: EditorUiState = {
  activeTool: 'video',
  isPlaying: false,
  exportResolution: '1080p',
  exportProgress: 0,
  isExporting: false,
  exportError: null,
};

const editorSlice = createSlice({
  name: 'editor',
  initialState,
  reducers: {
    setActiveTool(state, action: PayloadAction<EditorTool>) {
      state.activeTool = action.payload;
    },
    setIsPlaying(state, action: PayloadAction<boolean>) {
      state.isPlaying = action.payload;
    },
    setExportResolution(state, action: PayloadAction<ExportResolution>) {
      state.exportResolution = action.payload;
    },
    setExportProgress(state, action: PayloadAction<number>) {
      state.exportProgress = action.payload;
    },
    setIsExporting(state, action: PayloadAction<boolean>) {
      state.isExporting = action.payload;
      if (action.payload) {
        state.exportError = null;
        state.exportProgress = 0;
      }
    },
    setExportError(state, action: PayloadAction<string | null>) {
      state.exportError = action.payload;
      state.isExporting = false;
    },
    resetEditorUi() {
      return initialState;
    },
  },
});

export const {
  setActiveTool,
  setIsPlaying,
  setExportResolution,
  setExportProgress,
  setIsExporting,
  setExportError,
  resetEditorUi,
} = editorSlice.actions;

export default editorSlice.reducer;
