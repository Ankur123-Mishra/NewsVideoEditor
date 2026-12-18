import {createAsyncThunk, createSlice, PayloadAction} from '@reduxjs/toolkit';
import type {EditorProject, TemplateId} from '../../types';
import {getTemplateById} from '../../templates';
import {createId} from '../../utils/id';
import * as projectStorage from '../../services/storage/projectStorage';

export interface ProjectsState {
  items: EditorProject[];
  activeProjectId: string | null;
  loading: boolean;
  error: string | null;
}

const initialState: ProjectsState = {
  items: [],
  activeProjectId: null,
  loading: false,
  error: null,
};

export function createProjectFromTemplate(
  templateId: TemplateId,
  name?: string,
): EditorProject {
  const template = getTemplateById(templateId);
  if (!template) {
    throw new Error(`Unknown template: ${templateId}`);
  }
  const now = new Date().toISOString();
  const slotCount = template.videoSlotCount ?? 1;
  return {
    id: createId('prj'),
    name: name ?? `${template.name} Project`,
    templateId,
    createdAt: now,
    updatedAt: now,
    video: null,
    slotVideos: Array.from({length: slotCount}, () => null),
    slotClips: {},
    videoPlacement: {
      fitMode: 'fill',
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    },
    logo: {...template.defaults.logo},
    headlines: {
      main: {...template.defaults.headlines.main},
      secondary: {...template.defaults.headlines.secondary},
      location: {...template.defaults.headlines.location},
      dateTime: {...template.defaults.headlines.dateTime},
    },
    ticker: {
      ...template.defaults.ticker,
      messages: template.defaults.ticker.messages.map(m => ({...m})),
    },
    graphics: {...template.defaults.graphics},
    background: {...template.defaults.background},
  };
}

export const loadProjects = createAsyncThunk('projects/load', async () => {
  return projectStorage.loadAllProjects();
});

export const saveProject = createAsyncThunk(
  'projects/save',
  async (project: EditorProject) => {
    const updated = {...project, updatedAt: new Date().toISOString()};
    await projectStorage.saveProject(updated);
    return updated;
  },
);

export const deleteProject = createAsyncThunk(
  'projects/delete',
  async (projectId: string) => {
    await projectStorage.deleteProject(projectId);
    return projectId;
  },
);

export const duplicateProject = createAsyncThunk(
  'projects/duplicate',
  async (projectId: string, {getState}) => {
    const state = getState() as {projects: ProjectsState};
    const source = state.projects.items.find(p => p.id === projectId);
    if (!source) {
      throw new Error('Project not found');
    }
    const now = new Date().toISOString();
    const copy: EditorProject = {
      ...JSON.parse(JSON.stringify(source)),
      id: createId('prj'),
      name: `${source.name} Copy`,
      createdAt: now,
      updatedAt: now,
      lastExportedPath: undefined,
    };
    await projectStorage.saveProject(copy);
    return copy;
  },
);

const projectsSlice = createSlice({
  name: 'projects',
  initialState,
  reducers: {
    setActiveProject(state, action: PayloadAction<string | null>) {
      state.activeProjectId = action.payload;
    },
    upsertLocalProject(state, action: PayloadAction<EditorProject>) {
      const index = state.items.findIndex(p => p.id === action.payload.id);
      if (index >= 0) {
        state.items[index] = action.payload;
      } else {
        state.items.unshift(action.payload);
      }
      state.activeProjectId = action.payload.id;
    },
    updateActiveProject(
      state,
      action: PayloadAction<Partial<EditorProject>>,
    ) {
      const id = state.activeProjectId;
      if (!id) {
        return;
      }
      const index = state.items.findIndex(p => p.id === id);
      if (index < 0) {
        return;
      }
      state.items[index] = {
        ...state.items[index],
        ...action.payload,
        updatedAt: new Date().toISOString(),
      };
    },
  },
  extraReducers: builder => {
    builder
      .addCase(loadProjects.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadProjects.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(loadProjects.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to load projects';
      })
      .addCase(saveProject.fulfilled, (state, action) => {
        const index = state.items.findIndex(p => p.id === action.payload.id);
        if (index >= 0) {
          state.items[index] = action.payload;
        } else {
          state.items.unshift(action.payload);
        }
        state.activeProjectId = action.payload.id;
      })
      .addCase(deleteProject.fulfilled, (state, action) => {
        state.items = state.items.filter(p => p.id !== action.payload);
        if (state.activeProjectId === action.payload) {
          state.activeProjectId = null;
        }
      })
      .addCase(duplicateProject.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      });
  },
});

export const {setActiveProject, upsertLocalProject, updateActiveProject} =
  projectsSlice.actions;

export default projectsSlice.reducer;

export const selectActiveProject = (state: {projects: ProjectsState}) =>
  state.projects.items.find(p => p.id === state.projects.activeProjectId) ??
  null;
