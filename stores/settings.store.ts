import { create } from 'zustand';
import type { ExtensionSettings } from '@/types';
import { DEFAULT_SETTINGS } from '@/constants/prompts';

const STORAGE_KEY = 'ai-product-analyzer-settings';

interface SettingsStore {
  settings: ExtensionSettings;
  isLoaded: boolean;
  loadSettings: () => Promise<void>;
  updateSettings: (partial: Partial<ExtensionSettings>) => Promise<void>;
  addGoogleKey: (key: string) => Promise<void>;
  removeGoogleKey: (index: number) => Promise<void>;
  addOpenaiKey: (key: string) => Promise<void>;
  removeOpenaiKey: (index: number) => Promise<void>;
  updateOpenaiKey: (key: string) => Promise<void>;
  updateFalKey: (key: string) => Promise<void>;
}


// Lưu/đọc settings dùng browser.storage.local (WXT API, hoạt động trong cả Side Panel & Options page)
async function persistSettings(settings: ExtensionSettings): Promise<void> {
  try {
    await browser.storage.local.set({ [STORAGE_KEY]: settings });
  } catch {
    // Fallback cho môi trường dev
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }
}

function migrateSettings(s: ExtensionSettings): ExtensionSettings {
  // Migrate old single openaiKey → openaiKeys array
  if (!s.apiKeys.openaiKeys) {
    s.apiKeys.openaiKeys = [];
  }
  if (s.apiKeys.openaiKey && !s.apiKeys.openaiKeys.includes(s.apiKeys.openaiKey)) {
    s.apiKeys.openaiKeys.push(s.apiKeys.openaiKey);
  }
  if (s.apiKeys.activeOpenaiKeyIndex === undefined) {
    s.apiKeys.activeOpenaiKeyIndex = 0;
  }
  return s;
}

async function loadPersistedSettings(): Promise<ExtensionSettings> {
  try {
    const result = await browser.storage.local.get(STORAGE_KEY);
    const raw = (result[STORAGE_KEY] as ExtensionSettings) || DEFAULT_SETTINGS;
    return migrateSettings({ ...DEFAULT_SETTINGS, ...raw, apiKeys: { ...DEFAULT_SETTINGS.apiKeys, ...raw.apiKeys } });
  } catch {
    // Fallback cho môi trường dev
    const stored = localStorage.getItem(STORAGE_KEY);
    const raw = stored ? JSON.parse(stored) : DEFAULT_SETTINGS;
    return migrateSettings({ ...DEFAULT_SETTINGS, ...raw, apiKeys: { ...DEFAULT_SETTINGS.apiKeys, ...raw.apiKeys } });
  }
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  isLoaded: false,

  loadSettings: async () => {
    const settings = await loadPersistedSettings();
    set({ settings, isLoaded: true });
  },

  updateSettings: async (partial) => {
    const current = get().settings;
    const updated = { ...current, ...partial };
    set({ settings: updated });
    await persistSettings(updated);
  },

  addGoogleKey: async (key) => {
    const current = get().settings;
    const updatedKeys = [...current.apiKeys.googleAiKeys, key];
    const updated: ExtensionSettings = {
      ...current,
      apiKeys: { ...current.apiKeys, googleAiKeys: updatedKeys },
    };
    set({ settings: updated });
    await persistSettings(updated);
  },

  removeGoogleKey: async (index) => {
    const current = get().settings;
    const updatedKeys = current.apiKeys.googleAiKeys.filter((_, i) => i !== index);
    const updated: ExtensionSettings = {
      ...current,
      apiKeys: {
        ...current.apiKeys,
        googleAiKeys: updatedKeys,
        activeGoogleKeyIndex: Math.min(current.apiKeys.activeGoogleKeyIndex, Math.max(0, updatedKeys.length - 1)),
      },
    };
    set({ settings: updated });
    await persistSettings(updated);
  },

  addOpenaiKey: async (key) => {
    const current = get().settings;
    const updatedKeys = [...current.apiKeys.openaiKeys, key];
    const updated: ExtensionSettings = {
      ...current,
      apiKeys: { ...current.apiKeys, openaiKeys: updatedKeys, openaiKey: updatedKeys[0] },
    };
    set({ settings: updated });
    await persistSettings(updated);
  },

  removeOpenaiKey: async (index) => {
    const current = get().settings;
    const updatedKeys = current.apiKeys.openaiKeys.filter((_, i) => i !== index);
    const updated: ExtensionSettings = {
      ...current,
      apiKeys: {
        ...current.apiKeys,
        openaiKeys: updatedKeys,
        openaiKey: updatedKeys[0] || undefined,
        activeOpenaiKeyIndex: Math.min(current.apiKeys.activeOpenaiKeyIndex, Math.max(0, updatedKeys.length - 1)),
      },
    };
    set({ settings: updated });
    await persistSettings(updated);
  },

  updateOpenaiKey: async (key) => {
    const current = get().settings;
    const updated: ExtensionSettings = {
      ...current,
      apiKeys: { ...current.apiKeys, openaiKey: key },
    };
    set({ settings: updated });
    await persistSettings(updated);
  },

  updateFalKey: async (key) => {
    const current = get().settings;
    const updated: ExtensionSettings = {
      ...current,
      apiKeys: { ...current.apiKeys, falAiKey: key },
    };
    set({ settings: updated });
    await persistSettings(updated);
  },
}));

// Listen for storage changes from other contexts (Options <-> Side Panel <-> Background)
if (typeof browser !== 'undefined' && browser.storage && browser.storage.onChanged) {
  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes[STORAGE_KEY]) {
      const updatedSettings = changes[STORAGE_KEY].newValue as ExtensionSettings;
      if (updatedSettings) {
        useSettingsStore.getState().loadSettings(); // Force reload to ensure sync
      }
    }
  });
}

