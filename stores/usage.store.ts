import { create } from 'zustand';
import type { UsageStats } from '@/types';

// Quản lý Usage hằng ngày (Free 5 lượt/ngày)
const STORAGE_KEY = 'ai-product-analyzer-usage';

interface UsageStore {
  stats: UsageStats;
  isLoaded: boolean;
  loadUsage: () => Promise<void>;
  incrementAnalyses: () => Promise<void>;
  incrementGenerations: () => Promise<void>;
  checkReset: () => UsageStats;
  checkResetInternal: (stats: UsageStats) => UsageStats;
}

const DEFAULT_STATS: UsageStats = {
  analyses: 0,
  generations: 0,
  lastReset: Date.now(),
};

export const useUsageStore = create<UsageStore>((set, get) => ({
  stats: DEFAULT_STATS,
  isLoaded: false,

  loadUsage: async () => {
    try {
      const result = await browser.storage.local.get(STORAGE_KEY);
      const stored = (result[STORAGE_KEY] as UsageStats) || DEFAULT_STATS;
      
      const stats = get().checkResetInternal(stored);
      set({ stats, isLoaded: true });
    } catch {
      set({ stats: DEFAULT_STATS, isLoaded: true });
    }
  },

  checkResetInternal: (stats: UsageStats): UsageStats => {
    const last = new Date(stats.lastReset);
    const now = new Date();
    
    // Nếu khác ngày thì Reset về 0
    if (last.getDate() !== now.getDate() || 
        last.getMonth() !== now.getMonth() || 
        last.getFullYear() !== now.getFullYear()) {
      return { ...DEFAULT_STATS, lastReset: Date.now() };
    }
    return stats;
  },

  checkReset: () => {
    const stats = get().checkResetInternal(get().stats);
    set({ stats });
    return stats;
  },

  incrementAnalyses: async () => {
    const current = get().checkResetInternal(get().stats);
    const updated = { ...current, analyses: current.analyses + 1 };
    set({ stats: updated });
    await browser.storage.local.set({ [STORAGE_KEY]: updated });
  },

  incrementGenerations: async () => {
    const current = get().checkResetInternal(get().stats);
    const updated = { ...current, generations: current.generations + 1 };
    set({ stats: updated });
    await browser.storage.local.set({ [STORAGE_KEY]: updated });
  },
}));
