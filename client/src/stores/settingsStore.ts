import { create } from 'zustand';
import { getApiProviders, saveApiProviders } from '@/lib/db';
import type { ApiProvider } from '@/types';

const DEFAULT_PROVIDERS: ApiProvider[] = [
  {
    id: 'groq',
    name: 'groq',
    apiKey: 'YOUR_GROQ_API_KEY',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    enabled: true,
  },
  {
    id: 'openrouter',
    name: 'openrouter',
    apiKey: 'YOUR_OPENROUTER_API_KEY',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'nvidia/nemotron-3-super-120b-a12b:free',
    enabled: true,
  },
  {
    id: 'xai',
    name: 'xai',
    apiKey: 'YOUR_XAI_API_KEY',
    baseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-3',
    enabled: false,
  },
  {
    id: 'ollama',
    name: 'ollama',
    apiKey: 'ollama',
    baseUrl: 'http://localhost:11434',
    defaultModel: 'llama3.2',
    enabled: false,
  },
];

const GROQ_MODELS = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];

const OPENROUTER_MODELS = [
  'nvidia/nemotron-3-super-120b-a12b:free',
  'minimax/minimax-m2.5:free',
  'nousresearch/hermes-3-llama-3.1-405b:free',
  'openai/gpt-oss-120b:free',
];

const XAI_MODELS = ['grok-3', 'grok-3-mini'];

const OLLAMA_MODELS = ['llama3.2', 'llama3.1', 'mistral', 'mixtral'];

export const PROVIDER_MODELS: Record<string, string[]> = {
  groq: GROQ_MODELS,
  openrouter: OPENROUTER_MODELS,
  xai: XAI_MODELS,
  ollama: OLLAMA_MODELS,
};

interface SettingsState {
  providers: ApiProvider[];
  activeProvider: string | null;
  isLoading: boolean;
  loadProviders: () => Promise<void>;
  updateProvider: (id: string, updates: Partial<ApiProvider>) => Promise<void>;
  addProvider: (provider: Omit<ApiProvider, 'id'>) => Promise<void>;
  removeProvider: (id: string) => Promise<void>;
  setActiveProvider: (id: string | null) => void;
  getModelsForProvider: (providerId: string) => string[];
  getEnabledProvider: () => ApiProvider | undefined;
  getAllEnabledProviders: () => ApiProvider[];
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  providers: DEFAULT_PROVIDERS,
  activeProvider: null,
  isLoading: false,

  loadProviders: async () => {
    set({ isLoading: true });
    const saved = await getApiProviders();
    const merged = [...saved];
    let updated = false;

    for (const defaultProvider of DEFAULT_PROVIDERS) {
      const existingIndex = merged.findIndex((p) => p.id === defaultProvider.id);
      if (existingIndex === -1) {
        merged.push(defaultProvider);
        updated = true;
      } else {
        const existing = merged[existingIndex];
        if (!existing.apiKey && defaultProvider.apiKey) {
          merged[existingIndex] = { ...existing, apiKey: defaultProvider.apiKey };
          updated = true;
        }
        if (!existing.baseUrl && defaultProvider.baseUrl) {
          merged[existingIndex] = { ...existing, baseUrl: defaultProvider.baseUrl };
          updated = true;
        }
      }
    }

    if (updated) {
      await saveApiProviders(merged);
    }
    set({ providers: merged, isLoading: false });
  },

  updateProvider: async (id, updates) => {
    const providers = get().providers.map((p) => (p.id === id ? { ...p, ...updates } : p));
    set({ providers });
    await saveApiProviders(providers);
  },

  addProvider: async (provider) => {
    const newProvider: ApiProvider = {
      ...provider,
      id: `custom-${Date.now()}`,
    };
    const providers = [...get().providers, newProvider];
    set({ providers });
    await saveApiProviders(providers);
  },

  removeProvider: async (id) => {
    const providers = get().providers.filter((p) => p.id !== id);
    set({ providers });
    await saveApiProviders(providers);
  },

  setActiveProvider: (id) => set({ activeProvider: id }),

  getModelsForProvider: (providerId) => {
    return PROVIDER_MODELS[providerId] || [];
  },

  getEnabledProvider: () => {
    return get().providers.find((p) => p.enabled && p.apiKey);
  },

  getAllEnabledProviders: () => {
    return get().providers.filter((p) => p.enabled && p.apiKey);
  },
}));
