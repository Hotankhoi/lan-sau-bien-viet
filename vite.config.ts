import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages: https://hotankhoi.github.io/lan-sau-bien-viet/
const BASE = '/lan-sau-bien-viet/';

export default defineConfig({
  base: BASE,
  server: { port: 5173, host: '127.0.0.1' },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      output: { manualChunks: (id: string) => (id.includes('node_modules/phaser') ? 'phaser' : undefined) },
    },
  },
  plugins: [
    // PWA (mục 5.5): chơi được khi mạng yếu. Service worker đăng ký thủ công ở src/ui/lesson (virtual:pwa-register),
    // registerType "prompt" → hiện thông báo "Có bản mới – tải lại" thay vì kẹt ở bản cũ.
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      base: BASE,
      scope: BASE,
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Lặn Sâu: Sổ tay Biển Việt',
        short_name: 'Lặn Sâu',
        description: 'Game giáo dục: lặn khám phá, chụp ảnh và ghi nhận sinh vật biển Việt Nam.',
        lang: 'vi',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        background_color: '#04182b',
        theme_color: '#04182b',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // cache trước: mã, giao diện, ảnh nhỏ (thumbs + thumb ảnh thật). Ảnh thật cỡ lớn chỉ cache khi đã xem.
        globPatterns: ['**/*.{js,css,html,json,svg,png,woff2}', 'thumbs/*.webp', 'species/*-thumb.webp'],
        // SDK Firebase (~170 kB gzip) chỉ tải khi dùng lớp học (cần mạng) → không bắt mọi người chơi tải trước
        globIgnores: ['**/assets/firebase-*.js'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith(BASE + 'species/') && url.pathname.endsWith('.webp'),
            handler: 'CacheFirst',
            options: { cacheName: 'species-photos', expiration: { maxEntries: 150 } },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: { cacheName: 'fonts', expiration: { maxEntries: 20 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
});
