import { create } from 'zustand';
import type { ProductAnalysis } from '@/types';
import { StorageService } from '@/services/storage.service';

interface HistoryStore {
  analyses: ProductAnalysis[];
  isLoading: boolean;
  currentAnalysis: ProductAnalysis | null;

  loadHistory: () => Promise<void>;
  addAnalysis: (analysis: ProductAnalysis) => void;
  updateAnalysis: (analysis: ProductAnalysis) => void;
  setCurrentAnalysis: (analysis: ProductAnalysis | null) => void;
  deleteAnalysis: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
}

export const useHistoryStore = create<HistoryStore>((set, get) => ({
  analyses: [],
  isLoading: false,
  currentAnalysis: null,

  loadHistory: async () => {
    set({ isLoading: true });
    try {
      const analyses = await StorageService.getAllAnalyses();
      set({ analyses, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  addAnalysis: (analysis) => {
    set((state) => ({
      analyses: [analysis, ...state.analyses],
      currentAnalysis: analysis,
    }));
  },

  updateAnalysis: (analysis) => {
    set((state) => ({
      analyses: state.analyses.map((a) => (a.id === analysis.id ? analysis : a)),
      currentAnalysis: state.currentAnalysis?.id === analysis.id ? analysis : state.currentAnalysis,
    }));
  },

  setCurrentAnalysis: (analysis) => {
    set({ currentAnalysis: analysis });
  },

  deleteAnalysis: async (id) => {
    await StorageService.deleteAnalysis(id);
    set((state) => ({
      analyses: state.analyses.filter((a) => a.id !== id),
      currentAnalysis: state.currentAnalysis?.id === id ? null : state.currentAnalysis,
    }));
  },

  clearAll: async () => {
    await StorageService.clearAllAnalyses();
    set({ analyses: [], currentAnalysis: null });
  },
}));
