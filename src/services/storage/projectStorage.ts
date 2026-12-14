import AsyncStorage from '@react-native-async-storage/async-storage';
import type {EditorProject, ExportedVideoMeta} from '../../types';
import {StorageKeys} from '../../constants/storageKeys';

async function readIndex(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(StorageKeys.projectsIndex);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeIndex(ids: string[]): Promise<void> {
  await AsyncStorage.setItem(StorageKeys.projectsIndex, JSON.stringify(ids));
}

export async function saveProject(project: EditorProject): Promise<void> {
  const key = `${StorageKeys.projectPrefix}${project.id}`;
  await AsyncStorage.setItem(key, JSON.stringify(project));
  const index = await readIndex();
  if (!index.includes(project.id)) {
    await writeIndex([project.id, ...index]);
  }
}

export async function loadProject(
  projectId: string,
): Promise<EditorProject | null> {
  const raw = await AsyncStorage.getItem(
    `${StorageKeys.projectPrefix}${projectId}`,
  );
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as EditorProject;
  } catch {
    return null;
  }
}

export async function loadAllProjects(): Promise<EditorProject[]> {
  const ids = await readIndex();
  const projects: EditorProject[] = [];
  for (const id of ids) {
    const project = await loadProject(id);
    if (project) {
      projects.push(project);
    }
  }
  return projects.sort(
    (a, b) =>
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export async function deleteProject(projectId: string): Promise<void> {
  await AsyncStorage.removeItem(`${StorageKeys.projectPrefix}${projectId}`);
  const index = await readIndex();
  await writeIndex(index.filter(id => id !== projectId));
}

export async function saveExportsIndex(
  items: ExportedVideoMeta[],
): Promise<void> {
  await AsyncStorage.setItem(StorageKeys.exportsIndex, JSON.stringify(items));
}

export async function loadExportsIndex(): Promise<ExportedVideoMeta[]> {
  const raw = await AsyncStorage.getItem(StorageKeys.exportsIndex);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addExportedVideo(
  meta: ExportedVideoMeta,
): Promise<ExportedVideoMeta[]> {
  const current = await loadExportsIndex();
  const next = [meta, ...current];
  await saveExportsIndex(next);
  return next;
}
