# 🔧 Fix: ImageEditor "Loading workspace..." stuck

## Vấn đề từ screenshot:
- Gemini API: **200 OK**, 11477 bytes → API hoạt động tốt ✅
- ImageEditor: "Loading workspace..." mãi → **Ảnh không load được** ❌

## Root Cause:
Ảnh AliExpress có CORS protection, cả 2 chiến lược load đều fail:
1. **Direct load** (`<img crossOrigin="anonymous">`) → CORS block
2. **Background fetch** → Có thể timeout hoặc fail

## Giải pháp:

### Option 1: Skip ImageEditor cho Transform (KHUYẾN NGHỊ)

Vì Transform không cần edit ảnh, chỉ cần gửi ảnh gốc + instructions đến API.

**File:** `entrypoints/sidepanel/App.tsx:571-586`

```typescript
// TRƯỚC (line 571-586):
if (action === 'analysis') {
   handleRunAnalysis(undefined, undefined, false, '', { imageUrl, pageUrl, pageTitle });
} else if (action === 'save') {
   // Download...
} else {
   // Mở ImageEditor (cho Transform) ← VẤN ĐỀ Ở ĐÂY
   setEditorData({ imageUrl, pageUrl, pageTitle, action });
   setView('editor');
}

// SAU (skip ImageEditor, gọi Transform trực tiếp):
if (action === 'analysis') {
   handleRunAnalysis(undefined, undefined, false, '', { imageUrl, pageUrl, pageTitle });
} else if (action === 'save') {
   // Download...
} else if (action === 'transform') {
   // Transform trực tiếp, không qua ImageEditor
   const instructions = prompt('Enter transformation instructions (optional):') || 'Enhance and professionally remix this product image.';
   handleRunAnalysis(undefined, undefined, true, instructions, { imageUrl, pageUrl, pageTitle });
} else {
   // Fallback: mở editor
   setEditorData({ imageUrl, pageUrl, pageTitle, action });
   setView('editor');
}
```

### Option 2: Tăng timeout và thêm fallback

**File:** `components/ImageEditor/index.tsx:108-115`

```typescript
// Tăng timeout từ 30s → 60s
const timeoutId = setTimeout(() => {
  if (!cancelled) {
    console.error('[ImageEditor] Timeout after 60s. URL:', imageUrl);
    // Thử load bằng proxy hoặc skip editor
    setError('Image loading timed out. Click "AI Transform" to proceed without editing.');
    setLoading(false);
  }
}, 60000); // 60s thay vì 30s
```

### Option 3: Dùng proxy để bypass CORS

Thêm vào `entrypoints/background.ts`:

```typescript
// Fetch qua proxy
async function fetchImageViaProxy(imageUrl: string): Promise<{ base64: string; mimeType: string }> {
  const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(imageUrl)}`;
  const response = await fetch(proxyUrl);
  
  if (!response.ok) {
    throw new Error(`Proxy fetch failed: HTTP ${response.status}`);
  }
  
  const blob = await response.blob();
  const mimeType = blob.type || 'image/jpeg';
  const arrayBuffer = await blob.arrayBuffer();
  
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
```

---

## ✅ Khuyến nghị: Dùng Option 1

Transform không cần ImageEditor vì:
- User không cần edit/annotate ảnh
- Chỉ cần gửi ảnh gốc + instructions đến API
- Tránh CORS issues hoàn toàn

### Cách implement:

1. Mở file: `entrypoints/sidepanel/App.tsx`
2. Tìm dòng 571-586 (function `handleAnalyzeFromSidePanel`)
3. Thay đổi logic để skip ImageEditor khi `action === 'transform'`

### Test:
1. Right-click ảnh → "AI Transform (Remix)"
2. Nhập instructions (hoặc để trống)
3. API sẽ xử lý trực tiếp, không qua ImageEditor

---

## Vấn đề 2: Analysis có data nhưng không hiện

Nếu Gemini API trả về 200 OK nhưng UI không update:

**Kiểm tra:** Side Panel DevTools Console
- Right-click Side Panel → Inspect
- Xem có error: `[App] Analysis complete` không?

**Nguyên nhân có thể:**
1. Response parsing fail (`parseAnalysisSections`)
2. UI state update fail (Zustand store)
3. IndexedDB save fail

**Debug:**
```javascript
// Trong Side Panel Console:
browser.storage.local.get('ai-product-analyzer-history').then(console.log);
```

Xem có analysis nào với `status: 'done'` không?
