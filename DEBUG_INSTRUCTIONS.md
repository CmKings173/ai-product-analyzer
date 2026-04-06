# 🔍 Debug Instructions - Tại sao không thấy console logs

## Vấn đề hiện tại:
- Transform: "Loading workspace..." stuck mãi
- Analysis: "Analyzing..." stuck mãi, không hiện kết quả
- Console không hiện logs gì cả

## Cách mở Console đúng chỗ:

### 1. Background Service Worker Console (QUAN TRỌNG NHẤT)
```
1. Mở Chrome → chrome://extensions/
2. Bật "Developer mode" (góc trên bên phải)
3. Tìm "AI Product Analyzer"
4. Click vào chữ "service worker" (màu xanh) hoặc "Inspect views: service worker"
5. Console này sẽ hiện logs từ background.ts, gemini.service.ts, openai.service.ts
```

**Test ngay:** Gõ vào console này:
```javascript
console.log('Background console works!');
```

### 2. Side Panel DevTools
```
1. Click icon extension → Side Panel mở
2. Right-click vào Side Panel UI
3. Chọn "Inspect"
4. Console này sẽ hiện logs từ App.tsx, ImageEditor
```

### 3. Content Script Console
```
F12 trên trang AliExpress → Console tab
Logs từ content.ts
```

---

## Nguyên nhân chính:

### Transform stuck "Loading workspace...":
- **File:** `components/ImageEditor/index.tsx:109-115`
- **Timeout:** 30 giây (đã tăng từ 12s)
- **Nguyên nhân:** Ảnh AliExpress bị CORS block hoặc quá lớn
- **Xem logs:** Side Panel DevTools Console
- **Tìm:** `[ImageEditor]` logs

### Analysis stuck "Analyzing...":
- **File:** `services/gemini.service.ts:43-68` hoặc `services/openai.service.ts:27-53`
- **Timeout:** 60 giây (đã thêm timeout wrapper)
- **Nguyên nhân:** API call chậm hoặc API key hết quota
- **Xem logs:** Background Service Worker Console
- **Tìm:** `[handleAnalyzeRequest]`, `Gemini API timeout`, `OpenAI API timeout`

---

## Cách test:

### Test 1: Kiểm tra API Key
```javascript
// Trong Background Console:
browser.storage.local.get('ai-product-analyzer-settings').then(console.log);
```

Xem có `googleAiKeys` hoặc `openaiKey` không?

### Test 2: Test Gemini API trực tiếp
```javascript
// Trong Background Console:
import('@/services/gemini.service').then(({ geminiService }) => {
  geminiService.initialize(['YOUR_API_KEY_HERE']);
  geminiService.testConnection().then(console.log);
});
```

### Test 3: Xem lỗi trong Analysis
Khi click "Analyze", xem Background Console có logs:
- `[handleAnalyzeRequest] Started`
- `[handleAnalyzeRequest] Settings loaded`
- `[handleAnalyzeRequest] Calling AnalysisService.analyzeProduct...`
- `[handleAnalyzeRequest] Analysis complete`

Nếu stuck ở bước nào → đó là nơi bị lỗi.

---

## Rebuild extension:

```bash
cd /Users/chesterkings/Projects/batchvideo/ai-product-analyzer
npm run build
```

Sau đó:
1. Chrome → Extensions → AI Product Analyzer
2. Click nút "Reload" (icon mũi tên tròn)
3. Test lại

---

## Nếu vẫn không thấy logs:

**Nguyên nhân:** Build output không include source maps hoặc console.log bị strip

**Fix:**
1. Check `wxt.config.ts` có `sourcemap: true` không
2. Check build mode có phải production không (production thường strip logs)
3. Thử build dev mode: `npm run dev` thay vì `npm run build`
