import Dexie, { type EntityTable } from 'dexie';
import type { ProductAnalysis, AnalysisTemplate } from '@/types';

// IndexedDB database cho lưu trữ local
const db = new Dexie('AIProductAnalyzer') as Dexie & {
  analyses: EntityTable<ProductAnalysis, 'id'>;
  templates: EntityTable<AnalysisTemplate, 'id'>;
};

db.version(1).stores({
  analyses: 'id, timestamp, sourceDomain, status',
  templates: 'id, name, isDefault, isActive',
});

export const StorageService = {
  // === Analyses ===
  async saveAnalysis(analysis: ProductAnalysis): Promise<void> {
    await db.analyses.put(analysis);
  },

  async getAnalysis(id: string): Promise<ProductAnalysis | undefined> {
    return db.analyses.get(id);
  },

  async getAllAnalyses(limit = 50): Promise<ProductAnalysis[]> {
    return db.analyses.orderBy('timestamp').reverse().limit(limit).toArray();
  },

  async getAnalysesByDate(startDate: number, endDate: number): Promise<ProductAnalysis[]> {
    return db.analyses
      .where('timestamp')
      .between(startDate, endDate)
      .reverse()
      .sortBy('timestamp');
  },

  async deleteAnalysis(id: string): Promise<void> {
    await db.analyses.delete(id);
  },

  async clearAllAnalyses(): Promise<void> {
    await db.analyses.clear();
  },

  // === Templates ===
  async saveTemplate(template: AnalysisTemplate): Promise<void> {
    await db.templates.put(template);
  },

  async getTemplate(id: string): Promise<AnalysisTemplate | undefined> {
    return db.templates.get(id);
  },

  async getAllTemplates(): Promise<AnalysisTemplate[]> {
    return db.templates.toArray();
  },

  async deleteTemplate(id: string): Promise<void> {
    await db.templates.delete(id);
  },

  async getActiveTemplate(): Promise<AnalysisTemplate | undefined> {
    return db.templates.where('isActive').equals(1).first();
  },
};

export default db;
