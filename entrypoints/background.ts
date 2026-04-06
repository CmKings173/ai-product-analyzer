import type { ExtensionMessage, ProductAnalysis, ExtensionSettings } from '@/types';
import { AnalysisService } from '@/services/analysis.service';
import { aiOrchestrator } from '@/services/ai.orchestrator';

const SETTINGS_KEY = 'ai-product-analyzer-settings';

// Load settings từ browser.storage.local
async function getSettings(): Promise<ExtensionSettings> {
  const { DEFAULT_SETTINGS } = await import('@/constants/prompts');
  try {
    const result = await browser.storage.local.get(SETTINGS_KEY);
    return (result[SETTINGS_KEY] as ExtensionSettings) || DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default defineBackground(() => {
  // Mở Side Panel khi click icon extension
  browser.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch(console.error);

  // Context Menu: Xóa sạch cũ rồi tạo mới – bọc trong try/catch để dev mode không crash
  try {
    browser.contextMenus.removeAll().then(() => {
      try {
        browser.contextMenus.create({
          id: 'analyze-product-image',
          title: '🔍 Analyze Product with AI',
          contexts: ['image'],
        });
      } catch {
        // Dev mode: menu đã tồn tại, bỏ qua
      }
    });
  } catch {
    // Bỏ qua lỗi context menu trong dev mode
  }

  // Xử lý click context menu
  browser.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId !== 'analyze-product-image') return;
    if (!info.srcUrl || !tab?.id) return;

    await browser.sidePanel.open({ tabId: tab.id });

    setTimeout(() => {
      const msg: ExtensionMessage = {
        type: 'REQUEST_UI_EDITOR',
        payload: {
          imageUrl: info.srcUrl!,
          pageUrl: info.pageUrl || tab.url || '',
          pageTitle: tab.title,
        },
      };
      browser.runtime.sendMessage(msg).catch(console.error);
    }, 800);
  });

  // Xử lý messages từ content script và side panel
  browser.runtime.onMessage.addListener((message: ExtensionMessage, _sender, sendResponse) => {
    if (message.type === 'OPEN_SETTINGS') {
      browser.runtime.openOptionsPage();
      sendResponse({ ok: true });
      return true;
    }

    if (message.type === 'REQUEST_UI_EDITOR') {
      if (_sender.tab?.id) {
        browser.sidePanel.open({ tabId: _sender.tab.id }).catch(console.error);
      }
      setTimeout(() => {
        browser.runtime.sendMessage(message).catch(console.error);
      }, 500);
      sendResponse({ ok: true });
      return true;
    }

    if (message.type === 'EXECUTE_ANALYSIS') {
      handleAnalyzeRequest(message.payload)
        .then((result) => sendResponse({ ok: true, data: result }))
        .catch((err) => sendResponse({ ok: false, error: (err as Error).message }));
      return true;
    }

    if (message.type === 'FETCH_IMAGE_BASE64') {
      fetchImageAsBase64(message.payload.imageUrl)
        .then((data) => sendResponse({ ok: true, data }))
        .catch((err) => sendResponse({ ok: false, error: (err as Error).message }));
      return true;
    }

    if (message.type === 'DOWNLOAD_IMAGE') {
      const { imageUrl, filename } = message.payload;
      browser.downloads.download({
        url: imageUrl,
        filename: filename || `product_${Date.now()}.jpg`,
        saveAs: true,
      })
        .then(() => sendResponse({ ok: true }))
        .catch((err) => sendResponse({ ok: false, error: (err as Error).message }));
      return true;
    }

    return true;
  });
});

// Fetch image → base64 (chạy trong background có host_permissions, bypass CORS)
async function fetchImageAsBase64(imageUrl: string): Promise<{ base64: string; mimeType: string }> {
  // KHÔNG đặt mode/credentials/headers → để Chrome tự xử lý quyền host_permissions
  const response = await fetch(imageUrl);

  if (!response.ok) {
    throw new Error(`Failed to fetch image: HTTP ${response.status}`);
  }

  const blob = await response.blob();
  const mimeType = blob.type || 'image/jpeg';
  const arrayBuffer = await blob.arrayBuffer();

  // Chunked ArrayBuffer → Base64 (hiệu năng cao, an toàn cho Service Worker)
  const uint8Array = new Uint8Array(arrayBuffer);
  let binary = '';
  const CHUNK_SIZE = 8192;

  for (let i = 0; i < uint8Array.length; i += CHUNK_SIZE) {
    binary += String.fromCharCode.apply(
      null,
      Array.from(uint8Array.subarray(i, Math.min(i + CHUNK_SIZE, uint8Array.length)))
    );
  }

  const base64 = btoa(binary);
  return { base64, mimeType };
}

// Xử lý request phân tích sản phẩm
async function handleAnalyzeRequest(payload: {
  imageUrl: string;
  pageUrl: string;
  pageTitle?: string;
  base64?: string;
  mimeType?: string;
  isTransform?: boolean;
  instructions?: string;
  transformOptions?: { resolution: string; thinkingLevel: string; directMode: boolean; searchGrounding: boolean; aspectRatio?: string };
}): Promise<ProductAnalysis> {
  const settings = await getSettings();

  // Fetch image nếu base64 chưa được cung cấp
  let base64 = payload.base64;
  let mimeType = payload.mimeType;

  if (!base64 || !mimeType) {
    const fetched = await fetchImageAsBase64(payload.imageUrl);
    base64 = fetched.base64;
    mimeType = fetched.mimeType;
  }

  if (payload.isTransform) {
    if (!settings.apiKeys.falAiKey && !settings.apiKeys.openaiKeys?.length && !settings.apiKeys.googleAiKeys.length) {
      throw new Error('Please configure at least one API Key (Google AI, OpenAI, or Fal.ai) in Settings.');
    }

    const prompt = payload.instructions || 'Enhance and professionally remix this product image.';
    const generatedImageUrl = await aiOrchestrator.generateImage(prompt, settings, base64, mimeType, payload.transformOptions);

    return {
      id: `analysis_${Date.now()}`,
      timestamp: Date.now(),
      imageUrl: generatedImageUrl,
      sourceUrl: payload.pageUrl,
      sourceDomain: (() => {
        try {
          return new URL(payload.pageUrl).hostname;
        } catch {
          return 'unknown';
        }
      })(),
      productTitle: `Transformed (Remix): ${payload.pageTitle || 'Image'}`,
      model:
        settings.activeProvider === 'fal'
          ? settings.falModel
          : settings.activeProvider === 'openai'
            ? settings.openaiModel
            : settings.analysisModel,
      status: 'done',
      sections: [
        {
          emoji: '🎨',
          title: 'AI Transformation Result',
          content: `**Instructions used:**\n${prompt}\n\n*The image above is the transformed result generated by ${settings.activeProvider.toUpperCase()}.*`,
        },
      ],
    };
  }

  if (!settings.apiKeys.googleAiKeys.length && !settings.apiKeys.openaiKeys?.length) {
    throw new Error('Please add an API Key in Settings first.');
  }

  const result = await AnalysisService.analyzeProduct(
    payload.imageUrl,
    payload.pageUrl,
    settings,
    payload.pageTitle,
    base64,
    mimeType,
  );

  return result;
}
