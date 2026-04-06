export class FalService {
  private apiKey: string | null = null;
  private readonly baseUrl = 'https://fal.run';

  initialize(key: string) {
    if (!key) throw new Error('Fal.ai API Key is required.');
    this.apiKey = key;
  }

  private getHeaders(): HeadersInit {
    if (!this.apiKey) {
      throw new Error('FalService is not initialized with an API key.');
    }
    return {
      'Authorization': `Key ${this.apiKey}`,
      'Content-Type': 'application/json',
    };
  }

  /**
   * Sinh ảnh bằng Flux Image-to-Image (Remix)
   */
  async generateImageToImage(
    base64Data: string,
    mimeType: string,
    prompt: string,
    strength: number = 0.85
  ): Promise<string> {
    const dataUrl = `data:${mimeType};base64,${base64Data}`;

    const response = await fetch(`${this.baseUrl}/fal-ai/flux/dev/image-to-image`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        image_url: dataUrl,
        prompt: prompt,
        strength: strength,
        num_inference_steps: 28,
        guidance_scale: 3.5,
        enable_safety_checker: true,
      }),
    });

    if (!response.ok) {
      const errorJson = await response.json().catch(() => ({}));
      throw new Error(errorJson.detail || errorJson.error || `Fal.ai API Error: ${response.statusText}`);
    }

    const result = await response.json();
    if (result.images && result.images.length > 0) {
      return result.images[0].url; // URL of the generated image
    }

    throw new Error('No image was generated from Fal.ai');
  }

  /**
   * Test kết nối với mô hình schnell siêu nhẹ
   */
  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/fal-ai/flux/schnell`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          prompt: "a tiny cute blue robot",
          image_size: "square_hd",
          num_inference_steps: 1
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}

export const falService = new FalService();
