import type { ExtensionMessage } from '@/types';

// Content Script: Global Floating AI Menu (Robust Edition)
export default defineContentScript({
  matches: [
    '*://*.aliexpress.com/*',
    '*://*.amazon.com/*',
    '*://*.ebay.com/*',
    '*://*.etsy.com/*',
    '*://*.shopee.vn/*',
    '*://vi.aliexpress.com/*',
  ],
  runAt: 'document_idle',

  main() {
    // Tránh inject nhiều lần
    if (document.querySelector('#ai-analyzer-global-overlay')) return;

    // 1. Tạo Global Overlay Container (Absolute để đi theo scroll)
    const overlay = document.createElement('div');
    overlay.id = 'ai-analyzer-global-overlay';
    document.body.appendChild(overlay);

    const styleEl = document.createElement('style');
    styleEl.textContent = `
      #ai-analyzer-global-overlay {
        position: absolute;
        top: 0;
        left: 0;
        z-index: 2147483647;
        pointer-events: none;
        width: 100%;
        height: 100%;
      }

      .ai-analyzer-btn {
        position: absolute;
        pointer-events: auto;
        display: none;
        opacity: 0;
        transform: scale(0.8) translateY(-10px);
        transition: opacity 0.3s ease, transform 0.3s cubic-bezier(0.19, 1, 0.22, 1);
        cursor: pointer;
        padding: 8px;
        z-index: 2147483647;
      }

      .ai-analyzer-btn.visible {
        display: block;
        opacity: 1;
        transform: scale(1) translateY(0);
      }

      .ai-analyzer-icon-shield {
        width: 36px;
        height: 36px;
        background: linear-gradient(135deg, #3b82f6 0%, #1e40af 100%);
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid rgba(255,255,255,0.3);
        box-shadow: 0 8px 25px rgba(37, 99, 235, 0.5);
        transition: all 0.2s ease;
      }

      .ai-analyzer-btn:hover .ai-analyzer-icon-shield {
        transform: scale(1.1);
        box-shadow: 0 10px 30px rgba(37, 99, 235, 0.7);
        border-color: rgba(255,255,255,0.5);
      }

      .ai-analyzer-menu {
        position: absolute;
        background: rgba(15, 23, 42, 0.95);
        backdrop-filter: blur(20px);
        border: 1px solid rgba(255, 255, 255, 0.15);
        border-radius: 18px;
        width: 220px;
        padding: 10px;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
        color: white;
        font-family: 'Inter', system-ui, sans-serif;
        display: none;
        opacity: 0;
        transform: scale(0.95) translateY(10px);
        transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        pointer-events: auto;
        top: 48px;
        right: 8px;
      }

      .ai-analyzer-btn:hover .ai-analyzer-menu {
        display: block;
        opacity: 1;
        transform: scale(1) translateY(0);
      }

      .ai-analyzer-menu-header {
        font-size: 10px;
        font-weight: 800;
        color: rgba(255, 255, 255, 0.4);
        padding: 10px 14px;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        margin-bottom: 6px;
      }

      .ai-analyzer-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        border-radius: 12px;
        cursor: pointer;
        transition: all 0.2s;
        font-size: 14px;
        font-weight: 600;
        color: rgba(255, 255, 255, 0.9);
        margin-bottom: 4px;
      }

      .ai-analyzer-item:hover {
        background: rgba(255, 255, 255, 0.1);
        color: #60a5fa;
        transform: translateX(4px);
      }

      .ai-analyzer-item-pro {
        opacity: 0.4;
        cursor: not-allowed;
      }
      
      .ai-analyzer-item-pro:hover {
        transform: none;
        background: transparent;
      }

      .ai-analyzer-badge-pro {
        margin-left: auto;
        font-size: 9px;
        background: linear-gradient(to right, #f59e0b, #d97706);
        padding: 3px 6px;
        border-radius: 6px;
        color: white;
        font-weight: 800;
      }
    `;
    document.head.appendChild(styleEl);

    // 2. Tạo UI nút bấm duy nhất
    const btn = document.createElement('div');
    btn.className = 'ai-analyzer-btn';
    btn.innerHTML = `
      <div class="ai-analyzer-icon-shield">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
        </svg>
      </div>
      <div class="ai-analyzer-menu">
        <div class="ai-analyzer-menu-header">AI Image Studio</div>
        <div class="ai-analyzer-item" data-action="analysis">
          <span>🔍</span> Product Analysis
        </div>
        <div class="ai-analyzer-item" data-action="transform">
          <span>✨</span> AI Transform / Remix
        </div>
        <div class="ai-analyzer-item ai-analyzer-item-pro">
          <span>⚡</span> Quick Clone <span class="ai-analyzer-badge-pro">PRO</span>
        </div>
        <div class="ai-analyzer-item ai-analyzer-item-pro" style="border-bottom: 1px solid rgba(255, 255, 255, 0.05); padding-bottom: 12px; margin-bottom: 8px;">
          <span>💬</span> AI Chat <span class="ai-analyzer-badge-pro">PRO</span>
        </div>
        <div class="ai-analyzer-item" data-action="save">
          <span>📥</span> Download Image
        </div>
      </div>
    `;
    overlay.appendChild(btn);

    let currentTargetImg: HTMLImageElement | null = null;
    let hideTimer: any = null;

    const findImageUnderMouse = (e: MouseEvent): HTMLImageElement | null => {
      const target = e.target as HTMLElement;
      
      // Trường hợp 1: Trực tiếp là IMG
      if (target.tagName === 'IMG') return target as HTMLImageElement;
      
      // Trường hợp 2: AliExpress/Amazon Lens (div đè lên img)
      // Tìm trong các con của parent hoặc sibling gần nhất
      const parent = target.parentElement;
      if (parent) {
        const img = parent.querySelector('img');
        if (img) return img;
      }
      
      // Trường hợp 3: Nằm trong container của sản phẩm
      const container = target.closest('.pdp-info, .img-container, .main-image-container, .imgTagWrapper');
      if (container) {
        const img = container.querySelector('img');
        if (img) return img;
      }

      return null;
    };

    const updateBtnPosition = (img: HTMLImageElement) => {
      const rect = img.getBoundingClientRect();
      
      // KHÔNG dùng fixed cho Overlay, dùng absolute gắn body nên cộng thêm scroll
      const top = rect.top + window.scrollY + 12;
      const left = rect.right + window.scrollX - 52; // 36px icon + 16px padding

      btn.style.top = `${top}px`;
      btn.style.left = `${left}px`;
      btn.classList.add('visible');
    };

    // Lắng nghe di chuột toàn cục
    document.addEventListener('mouseover', (e) => {
      const img = findImageUnderMouse(e);
      
      if (img) {
        // Chỉ hiện cho ảnh có kích thước đủ lớn (tránh icon, thumb nhỏ)
        if (img.naturalWidth > 150 || img.naturalHeight > 150) {
          clearTimeout(hideTimer);
          currentTargetImg = img;
          updateBtnPosition(img);
          return;
        }
      } 
      
      // Nếu đang di chuột vào chính cái button/menu thì không ẩn
      if ((e.target as HTMLElement).closest('.ai-analyzer-btn')) {
        clearTimeout(hideTimer);
        return;
      }

      // Nếu không phải ảnh, bắt đầu đếm ngược để ẩn
      hideTimer = setTimeout(() => {
        btn.classList.remove('visible');
        currentTargetImg = null;
      }, 600); // 0.6s cho mượt
    }, true);

    // Xử lý sự kiện click trên Menu
    btn.querySelectorAll('.ai-analyzer-item[data-action]').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        const action = (e.currentTarget as HTMLElement).getAttribute('data-action') as any;
        
        if (currentTargetImg && action) {
          // Lưu ảnh hiện tại
          const imgUrl = currentTargetImg.src;
          
          btn.classList.remove('visible');

          const message: ExtensionMessage = {
            type: 'REQUEST_UI_EDITOR',
            payload: {
              imageUrl: imgUrl,
              pageUrl: window.location.href,
              pageTitle: document.title,
              action
            },
          };
          browser.runtime.sendMessage(message).catch(console.error);
        }
      });
    });
  },
});
