import {configureStore} from '@reduxjs/toolkit';
import projectsReducer from './slices/projectsSlice';
import editorReducer from './slices/editorSlice';
import frameEditorReducer from './slices/frameEditorSlice';

export const store = configureStore({
  reducer: {
    projects: projectsReducer,
    editor: editorReducer,
    frameEditor: frameEditorReducer,
  },
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
