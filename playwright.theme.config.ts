import { defineConfig } from '@playwright/test';

/**
 * Playwright cho CHỦ ĐỀ KHÁC chủ đề mặc định (luồng L – khung dùng lại, mục 7): build với VITE_THEME=<id> vào thư mục
 * riêng (dist/_theme-<id>, không đè bản build mặc định) rồi chạy vite preview. Mặc định chủ đề mẫu "mau-chu-de".
 *   npx playwright test -c playwright.theme.config.ts
 *   PW_THEME=<id> PW_PORT=4313 npx playwright test -c playwright.theme.config.ts
 */
const PORT = Number(process.env.PW_PORT ?? 4313);
const THEME = process.env.PW_THEME ?? 'mau-chu-de';
const OUT = `dist/_theme-${THEME}`;
const BASE_URL = `http://127.0.0.1:${PORT}/lan-sau-bien-viet/`;
/** spec tests/e2e/theme*.spec.ts chỉ chạy khi có biến này (npm run e2e với cấu hình mặc định sẽ bỏ qua) */
process.env.LAN_SAU_THEME_E2E = THEME;

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: /theme.*\.spec\.ts$/,
  timeout: 150_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    channel: process.env.PW_CHANNEL ?? 'msedge',
    launchOptions: { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] },
    trace: 'off',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 768 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
  ],
  webServer: {
    command: `npx vite build --outDir ${OUT} --emptyOutDir && npx vite preview --outDir ${OUT} --host 127.0.0.1 --port ${PORT} --strictPort`,
    env: { VITE_THEME: THEME },
    url: BASE_URL,
    reuseExistingServer: !!process.env.PW_REUSE,
    // máy chạy nhiều nhánh song song thì bước PWA (closeBundle) có lúc mất vài phút
    timeout: 600_000,
  },
});
