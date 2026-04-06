import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'AI Product Analyzer',
    description: 'Analyze any product image with AI for e-commerce insights. Powered by Google Gemini.',
    version: '1.0.0',
    permissions: [
      'sidePanel',
      'contextMenus',
      'storage',
      'activeTab',
      'downloads',
    ],
    host_permissions: [
      '<all_urls>',
    ],
    action: {
      default_title: 'AI Product Analyzer',
    },
    icons: {
      16: '/icon/16.png',
      32: '/icon/32.png',
      48: '/icon/48.png',
      128: '/icon/128.png',
    },
  },
});
