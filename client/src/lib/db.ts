import Dexie, { type Table } from 'dexie';
import type { ApiProvider, ContextFile, Project } from '@/types';

export class SwarmForgeDB extends Dexie {
  projects!: Table<Project, string>;
  files!: Table<ContextFile, string>;
  settings!: Table<{ key: string; value: unknown }, string>;

  constructor() {
    super('SwarmForgeDB');
    this.version(1).stores({
      projects: 'id, name, createdAt, updatedAt',
      files: 'id, projectId, type, uploadedAt',
      settings: 'key',
    });
  }
}

export const db = new SwarmForgeDB();

export async function getProjects(): Promise<Project[]> {
  return db.projects.orderBy('updatedAt').reverse().toArray();
}

export async function getProject(id: string): Promise<Project | undefined> {
  return db.projects.get(id);
}

export async function createProject(project: Project): Promise<string> {
  await db.projects.add(project);
  return project.id;
}

export async function updateProject(id: string, updates: Partial<Project>): Promise<void> {
  await db.projects.update(id, { ...updates, updatedAt: new Date() });
}

export async function deleteProject(id: string): Promise<void> {
  await db.projects.delete(id);
  await db.files.where('projectId').equals(id).delete();
}

export async function getFiles(projectId: string): Promise<ContextFile[]> {
  return db.files.where('projectId').equals(projectId).toArray();
}

export async function getFilesByType(projectId: string, type: string): Promise<ContextFile[]> {
  return db.files.where({ projectId, type }).toArray();
}

export async function addFile(file: ContextFile): Promise<string> {
  await db.files.add(file);
  return file.id;
}

export async function deleteFile(id: string): Promise<void> {
  await db.files.delete(id);
}

export async function updateFile(id: string, updates: Partial<ContextFile>): Promise<void> {
  await db.files.update(id, updates);
}

export async function getSetting<T>(key: string): Promise<T | undefined> {
  const record = await db.settings.get(key);
  return record?.value as T | undefined;
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  await db.settings.put({ key, value });
}

export async function getApiProviders(): Promise<ApiProvider[]> {
  const providers = await getSetting<ApiProvider[]>('apiProviders');
  return providers || [];
}

export async function saveApiProviders(providers: ApiProvider[]): Promise<void> {
  await setSetting('apiProviders', providers);
}
