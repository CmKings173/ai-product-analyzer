import type { ProductAnalysis, AnalysisSection, ExtensionSettings } from '@/types';
import { aiOrchestrator } from './ai.orchestrator';
import { StorageService } from './storage.service';
import { useUsageStore } from '@/stores/usage.store';

import { DEFAULT_ANALYSIS_PROMPT } from '@/constants/prompts';

function generateId(): string {
  return `analysis_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// Parse markdown response thành các sections
function parseAnalysisSections(rawText: string): AnalysisSection[] {
  const sections: AnalysisSection[] = [];

  // Split theo heading H2 (## emoji number. title)
  const parts = rawText.split(/(?=^##\s)/m);

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed || !trimmed.startsWith('##')) continue;

    // Tách tiêu đề khỏi nội dung
    const firstNewline = trimmed.indexOf('\n');
    if (firstNewline === -1) continue;

    const heading = trimmed.substring(0, firstNewline).replace(/^##\s*/, '').trim();
    const content = trimmed.substring(firstNewline + 1).trim();

    // Tìm emoji trong heading
    const emojiMatch = heading.match(/^([\p{Emoji_Presentation}\p{Extended_Pictographic}\u200d\uFE0F]+)/u);
    const emoji = emojiMatch ? emojiMatch[1].trim() : '📋';
    const title = heading.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\u200d\uFE0F]+/u, '').replace(/^\s*\d+\.?\s*/, '').trim();

    if (title) {
      sections.push({ emoji, title, content });
    }
  }

  // Fallback: nếu không parse được sections, trả về raw text
  if (sections.length === 0) {
    sections.push({
      emoji: '📋',
      title: 'Analysis Result',
      content: rawText,
    });
  }

  return sections;
}

export const AnalysisService = {
  async analyzeProduct(
    imageUrl: string,
    pageUrl: string,
    settings: ExtensionSettings,
    pageTitle?: string,
    preloadedBase64?: string,
    preloadedMimeType?: string,
  ): Promise<ProductAnalysis> {
    const id = generateId();
    let sourceDomain = '';
    try {
      sourceDomain = new URL(pageUrl).hostname;
    } catch {
      sourceDomain = 'unknown';
    }

    const analysis: ProductAnalysis = {
      id,
      timestamp: Date.now(),
      imageUrl,
      sourceUrl: pageUrl,
      sourceDomain,
      productTitle: pageTitle,
      model: settings.analysisModel,
      sections: [],
      status: 'analyzing',
    };

    // Lưu vào IndexedDB ngay (status: analyzing)
    await StorageService.saveAnalysis(analysis);

    try {
      // Sử dụng base64 đã được preload từ background (bypass CORS)
      let base64 = preloadedBase64;
      let mimeType = preloadedMimeType || 'image/jpeg';

      if (!base64) {
        // Fallback: fetch trực tiếp (chỉ hoạt động nếu có quyền)
        const response = await fetch(imageUrl);
        const blob = await response.blob();
        mimeType = blob.type || 'image/jpeg';
        const arrayBuffer = await blob.arrayBuffer();
        // Sử dụng phương pháp Chunked để tránh lỗi Stack Limit và tối ưu tốc độ
        const uint8Array = new Uint8Array(arrayBuffer);
        let binary = '';
        const CHUNK_SIZE = 8192;
        for (let i = 0; i < uint8Array.length; i += CHUNK_SIZE) {
          binary += String.fromCharCode.apply(null, Array.from(uint8Array.subarray(i, i + CHUNK_SIZE)));
        }
        base64 = btoa(binary);
      }
      
      // Lưu lại base64 để render UI xuất PDF mượt mà (tránh lỗi CORS Taint)
      analysis.imageBase64 = base64;

      // Chuẩn bị prompt
      const prompt = DEFAULT_ANALYSIS_PROMPT.replace('{LANGUAGE}', settings.analysisLanguage);

      // Gọi AI Orchestrator (Google / OpenAI)
      const rawResponse = await aiOrchestrator.analyzeImage(
        base64,
        mimeType,
        prompt,
        settings
      );

      // Tăng số lượng phân tích trong ngày
      await useUsageStore.getState().incrementAnalyses();


      // Parse kết quả thành các sections
      analysis.rawResponse = rawResponse;
      analysis.sections = parseAnalysisSections(rawResponse);
      analysis.status = 'done';
    } catch (error) {
      analysis.status = 'error';
      analysis.error = (error as Error).message;
    }

    // Lưu kết quả cuối cùng
    await StorageService.saveAnalysis(analysis);
    return analysis;
  },
};
