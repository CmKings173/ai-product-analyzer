import OpenAI from 'openai';

// Wrapper service cho OpenAI API (Vision & DALL-E)
export class OpenAiService {
  private client: OpenAI | null = null;
  private apiKeys: string[] = [];
  private currentKeyIndex = 0;

  initialize(apiKeys: string | string[]) {
    const keys = Array.isArray(apiKeys) ? apiKeys : [apiKeys];
    this.apiKeys = keys.filter(k => k.trim() !== '');
    if (this.apiKeys.length > 0) {
      this.client = new OpenAI({ 
        apiKey: this.apiKeys[0],
        dangerouslyAllowBrowser: true
      });
      this.currentKeyIndex = 0;
    }
  }

  private rotateKey(): boolean {
    if (this.apiKeys.length <= 1) return false;
    this.currentKeyIndex = (this.currentKeyIndex + 1) % this.apiKeys.length;
    this.client = new OpenAI({
      apiKey: this.apiKeys[this.currentKeyIndex],
      dangerouslyAllowBrowser: true,
    });
    return true;
  }

  async analyzeImage(
    imageBase64: string,
    mimeType: string,
    systemPrompt: string,
    model: string = 'gpt-4o'
  ): Promise<string> {
    if (!this.client) {
      throw new Error('OpenAI API chưa được khởi tạo. Vui lòng thêm OpenAI API Key trong Settings.');
    }

    const maxRetries = this.apiKeys.length;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const apiCallPromise = this.client.chat.completions.create({
          model,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'image_url',
                  image_url: {
                    url: `data:${mimeType};base64,${imageBase64}`,
                  },
                },
                {
                  type: 'text',
                  text: systemPrompt,
                },
              ],
            },
          ],
        });

        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('OpenAI API timeout after 60s')), 60000);
        });

        const response = await Promise.race([apiCallPromise, timeoutPromise]);

        const content = response.choices[0]?.message?.content;
        if (!content) throw new Error('AI không trả về kết quả. Thử lại với ảnh khác.');
        return content;
      } catch (error) {
        lastError = error as Error;
        const msg = (error as Error).message || '';
        if (msg.includes('429') || msg.includes('quota') || msg.includes('rate')) {
          if (!this.rotateKey()) throw lastError;
          continue;
        }
        throw error;
      }
    }
    throw lastError || new Error('Tất cả OpenAI API keys đều bị lỗi.');
  }

  async generateImage(
    prompt: string,
    options: {
      size?: '256x256' | '512x512' | '1024x1024';
      quality?: 'standard' | 'hd';
    } = {}
  ): Promise<string> {
    if (!this.client) {
      throw new Error('OpenAI API chưa được khởi tạo.');
    }

    try {
      const response = await this.client.images.generate({
        model: 'dall-e-3',
        prompt,
        n: 1,
        size: '1024x1024',
        quality: options.quality || 'standard',
        response_format: 'b64_json',
      });

      const b64 = response.data?.[0]?.b64_json;
      if (!b64) throw new Error('Không thể sinh ảnh. Thử lại sau.');
      return `data:image/png;base64,${b64}`;

    } catch (error) {
      throw new Error(`DALL-E Error: ${(error as any).message}`);
    }
  }

  async generateImageFromImage(
    base64Data: string,
    mimeType: string,
    prompt: string,
  ): Promise<string> {
    if (!this.client) {
      throw new Error('OpenAI API chưa được khởi tạo.');
    }

    const maxRetries = this.apiKeys.length;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const apiCallPromise = this.client.chat.completions.create({
          model: 'gpt-4o',
          messages: [
            {
              role: 'system',
              content: 'You are an expert image editor. The user will provide an image and editing instructions. Describe the resulting image in extreme detail so it can be recreated by an image generation model. Include exact colors, composition, lighting, style, textures, and all visual elements.',
            },
            {
              role: 'user',
              content: [
                {
                  type: 'image_url',
                  image_url: { url: `data:${mimeType};base64,${base64Data}` },
                },
                {
                  type: 'text',
                  text: `Based on this image, apply the following transformation: ${prompt}\n\nDescribe the resulting image in extreme detail for recreation.`,
                },
              ],
            },
          ],
          max_tokens: 1500,
        });

        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('OpenAI Vision timeout after 90s')), 90000);
        });

        const visionResponse = await Promise.race([apiCallPromise, timeoutPromise]);
        const description = visionResponse.choices[0]?.message?.content;
        if (!description) throw new Error('GPT-4o không trả về mô tả ảnh.');

        const imgResponse = await this.client.images.generate({
          model: 'dall-e-3',
          prompt: description,
          n: 1,
          size: '1024x1024',
          quality: 'hd',
          response_format: 'b64_json',
        });

        const b64 = imgResponse.data?.[0]?.b64_json;
        if (!b64) throw new Error('DALL-E không sinh được ảnh.');
        return `data:image/png;base64,${b64}`;

      } catch (error) {
        lastError = error as Error;
        const msg = (error as Error).message || '';
        if (msg.includes('429') || msg.includes('quota') || msg.includes('rate')) {
          if (!this.rotateKey()) throw lastError;
          continue;
        }
        throw error;
      }
    }
    throw lastError || new Error('Tất cả OpenAI API keys đều bị lỗi.');
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    if (!this.client) {
      return { success: false, message: 'Chưa có API key' };
    }

    try {
      await this.client.models.list();
      return { success: true, message: 'Connection OK' };
    } catch (error) {
      return { success: false, message: (error as any).message };
    }
  }
}

// Singleton instance
export const openAiService = new OpenAiService();
