import { GoogleGenAI } from '@google/genai';
import type { AnalysisModel, TransformOptions } from '@/types';

// Wrapper service cho Google Gemini API
// Gọi trực tiếp từ extension, API key lưu tại local storage

export class GeminiService {
  private client: GoogleGenAI | null = null;
  private apiKeys: string[] = [];
  private currentKeyIndex = 0;

  initialize(apiKeys: string[]) {
    this.apiKeys = apiKeys.filter(k => k.trim() !== '');
    if (this.apiKeys.length > 0) {
      this.client = new GoogleGenAI({ apiKey: this.apiKeys[0] });
      this.currentKeyIndex = 0;
    }
  }

  private rotateKey(): boolean {
    // Failover: thử key tiếp theo khi key hiện tại bị rate-limited
    if (this.apiKeys.length <= 1) return false;
    this.currentKeyIndex = (this.currentKeyIndex + 1) % this.apiKeys.length;
    this.client = new GoogleGenAI({ apiKey: this.apiKeys[this.currentKeyIndex] });
    return true;
  }

  async analyzeImage(
    imageBase64: string,
    mimeType: string,
    systemPrompt: string,
    model: AnalysisModel = 'gemini-2.5-flash',
  ): Promise<string> {
    if (!this.client) {
      throw new Error('Gemini API chưa được khởi tạo. Vui lòng thêm Google AI API Key trong Settings.');
    }

    const maxRetries = this.apiKeys.length;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        // Timeout wrapper: 120 giây cho mỗi API call
        const apiCallPromise = this.client.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    data: imageBase64,
                    mimeType,
                  },
                },
                {
                  text: systemPrompt,
                },
              ],
            },
          ],
        });

        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('Gemini API timeout after 120s')), 120000);
        });

        const response = await Promise.race([apiCallPromise, timeoutPromise]);

        const text = response.text;
        if (!text) throw new Error('AI không trả về kết quả. Thử lại với ảnh khác.');
        return text;
      } catch (error) {
        lastError = error as Error;
        const errorMessage = (error as Error).message || '';

        // Nếu bị rate limit hoặc quota exceeded → thử key khác
        if (errorMessage.includes('429') || errorMessage.includes('quota') || errorMessage.includes('rate')) {
          const rotated = this.rotateKey();
          if (!rotated) throw lastError;
          continue;
        }

        throw error;
      }
    }

    throw lastError || new Error('Tất cả API keys đều bị lỗi.');
  }

  async generateImage(
    imageBase64: string,
    mimeType: string,
    prompt: string,
    transformOptions?: TransformOptions,
  ): Promise<string> {
    if (!this.client) {
      throw new Error('Gemini API chưa được khởi tạo.');
    }

    const transformPrompt = `Transform this product image based on these instructions: ${prompt}`;

    // Map thinkingLevel → budgetTokens cho Gemini thinking config
    let thinkingBudget: number | undefined;
    if (transformOptions?.thinkingLevel) {
      const level = transformOptions.thinkingLevel.toLowerCase();
      if (level.includes('minimal')) thinkingBudget = 128;
      else if (level.includes('low')) thinkingBudget = 1024;
      else if (level.includes('medium')) thinkingBudget = 4096;
      else if (level.includes('high')) thinkingBudget = 8192;
    }

    // Build config object
    const config: Record<string, any> = {
      responseModalities: ['TEXT', 'IMAGE'],
    };
    if (thinkingBudget !== undefined) {
      config.thinkingConfig = { thinkingBudget };
    }
    if (transformOptions?.searchGrounding) {
      config.tools = [{ googleSearch: {} }];
    }

    // Dùng gemini-3.1-flash-image-preview (hỗ trợ native image generation)
    // Theo docs: https://ai.google.dev/gemini-api/docs/image-generation
    const apiCallPromise = this.client.models.generateContent({
      model: 'gemini-3.1-flash-image-preview',
      contents: [
        {
          text: transformPrompt,
        },
        {
          inlineData: {
            mimeType,
            data: imageBase64,
          },
        },
      ],
      config,
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Gemini generateImage timeout after 120s')), 120000);
    });

    const response = await Promise.race([apiCallPromise, timeoutPromise]);

    // Tìm image part trong response (theo docs JS SDK)
    const parts = response.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (part.inlineData?.data) {
        const imgMime = part.inlineData.mimeType || 'image/png';
        return `data:${imgMime};base64,${part.inlineData.data}`;
      }
    }

    // Fallback: nếu không có image part
    const text = response.text;
    if (text) {
      throw new Error(`Gemini không trả về ảnh. Response: ${text.slice(0, 200)}`);
    }

    throw new Error('Gemini không trả về kết quả ảnh. Thử lại hoặc dùng Fal.ai/OpenAI.');
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    if (!this.client) {
      return { success: false, message: 'Chưa có API key' };
    }

    try {
      const response = await this.client.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{ role: 'user', parts: [{ text: 'Say "Connection OK" in exactly 2 words.' }] }],
      });
      return { success: true, message: response.text || 'OK' };
    } catch (error) {
      return { success: false, message: (error as Error).message };
    }
  }
}

// Singleton instance
export const geminiService = new GeminiService();
