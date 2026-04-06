import { geminiService } from './gemini.service';
import { openAiService } from './openai.service';
import { falService } from './fal.service';
import type { ExtensionSettings, TransformOptions } from '@/types';

// AI Orchestrator: Routing logic cho đa nền tảng (Google / OpenAI)
export class AiOrchestrator {
  private static instance: AiOrchestrator;

  private constructor() {}

  static getInstance(): AiOrchestrator {
    if (!AiOrchestrator.instance) {
      AiOrchestrator.instance = new AiOrchestrator();
    }
    return AiOrchestrator.instance;
  }

  async analyzeImage(
    imageBase64: string,
    mimeType: string,
    systemPrompt: string,
    settings: ExtensionSettings
  ): Promise<string> {
    const provider = settings.activeProvider || 'google';

    if (provider === 'openai') {
      if (!settings.apiKeys.openaiKeys?.length) throw new Error('Vui lòng thêm OpenAI API Key trong Settings.');
      openAiService.initialize(settings.apiKeys.openaiKeys);
      return openAiService.analyzeImage(imageBase64, mimeType, systemPrompt, settings.openaiModel);
    } else {
      if (!settings.apiKeys.googleAiKeys.length) throw new Error('Vui lòng thêm Google AI API Key trong Settings.');
      geminiService.initialize(settings.apiKeys.googleAiKeys);
      return geminiService.analyzeImage(imageBase64, mimeType, systemPrompt, settings.analysisModel);
    }
  }

  async generateImage(
    prompt: string,
    settings: ExtensionSettings,
    base64Data?: string,
    mimeType?: string,
    transformOptions?: TransformOptions
  ): Promise<string> {
    const provider = settings.activeProvider;

    // Enrich prompt với aspect ratio nếu có
    let enrichedPrompt = prompt;
    if (transformOptions?.aspectRatio && transformOptions.aspectRatio !== 'Auto from crop') {
      enrichedPrompt += `\n\nOutput aspect ratio: ${transformOptions.aspectRatio}.`;
    }

    if (provider === 'fal') {
      if (!settings.apiKeys.falAiKey) throw new Error('Vui lòng thêm Fal.ai API Key trong Settings để sử dụng FLUX.');
      falService.initialize(settings.apiKeys.falAiKey);
      
      if (base64Data && mimeType) {
        return falService.generateImageToImage(base64Data, mimeType, enrichedPrompt);
      } else {
        throw new Error('Thiếu ảnh gốc để thực hiện Transform/Remix.');
      }
    }

    // Fallback OpenAI (GPT-4o Vision → DALL-E 3)
    if (settings.apiKeys.openaiKeys?.length) {
      openAiService.initialize(settings.apiKeys.openaiKeys);
      if (base64Data && mimeType) {
        return openAiService.generateImageFromImage(base64Data, mimeType, enrichedPrompt);
      }
      return openAiService.generateImage(enrichedPrompt, { quality: 'standard' });
    }

    // Fallback Google AI (Gemini) - transform via Gemini image generation
    if (settings.apiKeys.googleAiKeys.length && base64Data && mimeType) {
      geminiService.initialize(settings.apiKeys.googleAiKeys);
      return geminiService.generateImage(base64Data, mimeType, enrichedPrompt, transformOptions);
    }

    throw new Error('Vui lòng thêm ít nhất một API Key (Google AI, OpenAI, hoặc Fal.ai) trong Settings.');
  }
}

export const aiOrchestrator = AiOrchestrator.getInstance();
