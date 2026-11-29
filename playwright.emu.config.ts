import { defineConfig } from '@playwright/test';

/**
 * Kiểm thử toàn luồng lớp học trên Firebase Emulator Suite (mục 6.8):
 * giáo viên tạo lớp → học sinh vào lớp → làm bài → giáo viên xem kết quả + xuất CSV.
 * Chạy: `npm run e2e:emu` (tự bật emulator Auth + Firestore, build bản có VITE_FIREBASE_EMULATOR=1 vào dist-emu/).
 * Bản build này chỉ để kiểm thử trên máy – không bao giờ deploy.
 */
const PORT = Number(process.env.PW_PORT ?? 4195);
const BASE_URL = `http://127.0.0.1:${PORT}/lan-sau-bien-viet/`;

export default defineConfig({
  testDir: 'tests/e2e-emu',
  timeout: 180_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    channel: process.env.PW_CHANNEL ?? 'msedge',
    launchOptions: { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] },
    trace: 'off',
    acceptDownloads: true,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 768 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
  ],
  webServer: {
    command: `npx vite build --outDir dist-emu --emptyOutDir && npx vite preview --outDir dist-emu --host 127.0.0.1 --port ${PORT} --strictPort`,
    env: { VITE_FIREBASE_EMULATOR: '1' },
    url: BASE_URL,
    reuseExistingServer: !!process.env.PW_REUSE,
    timeout: 240_000,
  },
});
