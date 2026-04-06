// Kết quả phân tích sản phẩm từ AI
export interface ProductAnalysis {
  id: string;
  timestamp: number;
  imageUrl: string;
  imageBase64?: string;
  productTitle?: string;
  sourceUrl: string;
  sourceDomain: string;
  model: string;
  sections: AnalysisSection[];
  status: 'pending' | 'analyzing' | 'done' | 'error';
  error?: string;
  rawResponse?: string;
}

export interface AnalysisSection {
  emoji: string;
  title: string;
  content: string;
  evidenceType?: 'DATA' | 'INFERRED' | 'SPECULATIVE';
}

// Cấu hình API Keys
export interface ApiKeyConfig {
  googleAiKeys: string[];
  openaiKeys: string[];
  openaiKey?: string; // deprecated, kept for migration
  falAiKey?: string;
  activeGoogleKeyIndex: number;
  activeOpenaiKeyIndex: number;
}


// Prompt template lưu local cho Transform
export interface SavedPrompt {
  id: string;
  name: string;
  prompt: string;
  createdAt: number;
}

// Cấu hình extension
export interface ExtensionSettings {
  apiKeys: ApiKeyConfig;
  analysisModel: AnalysisModel;
  openaiModel: 'gpt-4o' | 'gpt-4o-mini' | 'gpt-4-turbo' | 'dall-e-3';
  falModel: 'flux.1' | 'flux-inpaint' | 'kling-2.5';
  activeProvider: 'google' | 'openai' | 'fal';
  analysisLanguage: string;
  reasoningEffort: 'low' | 'medium' | 'high';
  enableOnAllSites: boolean;
  downloadFolder: string;
  autoDownload: boolean;
  activeTemplateId: string;
  customPrompts?: SavedPrompt[];
}

export interface UsageStats {
  analyses: number;
  generations: number;
  lastReset: number; // timestamp
}


export type AnalysisModel =
  | 'gemini-2.5-flash'
  | 'gemini-2.5-pro'
  | 'gemini-2.0-flash'
  | 'gemini-1.5-pro';

export interface AnalysisTemplate {
  id: string;
  name: string;
  systemPrompt: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: number;
}

// Options truyền từ ImageEditor xuống AI service khi Transform
export interface TransformOptions {
  resolution: string;       // '1K' | '2K (Default)' | '4K'
  thinkingLevel: string;    // 'Minimal (Default)' | 'Low' | 'Medium' | 'High'
  directMode: boolean;
  searchGrounding: boolean;
  aspectRatio?: string;     // e.g. '1:1', '16:9'
}

// Message passing giữa content script, background, side panel
export type ExtensionMessage =
  | { type: 'REQUEST_UI_EDITOR'; payload: { imageUrl: string; pageUrl: string; pageTitle?: string; action?: 'analysis' | 'transform' | 'save' } }
  | { type: 'EXECUTE_ANALYSIS'; payload: { imageUrl: string; pageUrl: string; pageTitle?: string; base64?: string; mimeType?: string; isTransform?: boolean; instructions?: string; transformOptions?: TransformOptions } }
  | { type: 'FETCH_IMAGE_BASE64'; payload: { imageUrl: string } }
  | { type: 'ANALYSIS_STARTED'; payload: { id: string } }
  | { type: 'ANALYSIS_PROGRESS'; payload: { id: string; text: string } }
  | { type: 'ANALYSIS_COMPLETE'; payload: ProductAnalysis }
  | { type: 'ANALYSIS_ERROR'; payload: { id: string; error: string } }
  | { type: 'OPEN_SETTINGS'; payload?: undefined }
  | { type: 'GET_SETTINGS'; payload?: undefined }
  | { type: 'SETTINGS_UPDATED'; payload: ExtensionSettings }
  | { type: 'DOWNLOAD_IMAGE'; payload: { imageUrl: string; filename?: string } };
