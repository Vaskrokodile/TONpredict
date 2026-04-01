import { v4 as uuidv4 } from 'uuid';
import { create } from 'zustand';
import {
  addFile as dbAddFile,
  createProject as dbCreateProject,
  deleteFile as dbDeleteFile,
  deleteProject as dbDeleteProject,
  updateFile as dbUpdateFile,
  updateProject as dbUpdateProject,
  getFiles,
  getProjects,
} from '@/lib/db';
import type { ContextFile, Project } from '@/types';

interface ProjectState {
  projects: Project[];
  activeProjectId: string | null;
  files: ContextFile[];
  isLoading: boolean;
  loadProjects: () => Promise<void>;
  setActiveProject: (id: string | null) => void;
  createProject: (name: string, description: string) => Promise<Project>;
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  loadFiles: (projectId: string) => Promise<void>;
  addFile: (file: Omit<ContextFile, 'id' | 'uploadedAt'>) => Promise<void>;
  removeFile: (id: string) => Promise<void>;
  updateFile: (id: string, name: string, content: string) => Promise<void>;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  activeProjectId: null,
  files: [],
  isLoading: false,

  loadProjects: async () => {
    set({ isLoading: true });
    const projects = await getProjects();
    set({ projects, isLoading: false });
  },

  setActiveProject: (id) => {
    set({ activeProjectId: id });
    if (id) {
      get().loadFiles(id);
    } else {
      set({ files: [] });
    }
  },

  createProject: async (name, description) => {
    const project: Project = {
      id: uuidv4(),
      name,
      description,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await dbCreateProject(project);
    set((state) => ({ projects: [project, ...state.projects] }));
    return project;
  },

  updateProject: async (id, updates) => {
    await dbUpdateProject(id, updates);
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id ? { ...p, ...updates, updatedAt: new Date() } : p,
      ),
    }));
  },

  deleteProject: async (id) => {
    await dbDeleteProject(id);
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
      activeProjectId: state.activeProjectId === id ? null : state.activeProjectId,
    }));
  },

  loadFiles: async (projectId) => {
    const files = await getFiles(projectId);
    set({ files });
  },

  addFile: async (fileData) => {
    const file: ContextFile = {
      ...fileData,
      id: uuidv4(),
      uploadedAt: new Date(),
    };
    await dbAddFile(file);
    set((state) => ({ files: [...state.files, file] }));
  },

  removeFile: async (id) => {
    await dbDeleteFile(id);
    set((state) => ({ files: state.files.filter((f) => f.id !== id) }));
  },

  updateFile: async (id, name, content) => {
    await dbUpdateFile(id, { name, content });
    set((state) => ({
      files: state.files.map((f) => (f.id === id ? { ...f, name, content } : f)),
    }));
  },
}));
