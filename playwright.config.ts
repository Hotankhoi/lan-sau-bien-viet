import { defineConfig } from '@playwright/test';

/**
 * Smoke test trên bản build production (vite preview, cùng base /lan-sau-bien-viet/).
 * Dùng Edge/Chrome có sẵn trên máy (không tải trình duyệt riêng): đặt PW_CHANNEL=chrome nếu không có Edge.
 * Nhiều nhánh chạy cùng lúc thì đặt PW_PORT khác nhau.
 */
const PORT = Number(process.env.PW_PORT ?? 4173);
const BASE_URL = `http://127.0.0.1:${PORT}/lan-sau-bien-viet/`;

/** Bản build có cấu hình Firebase thật: e2e không bao giờ được chạm tới máy chủ thật → các tên miền này không phân giải được. */
const BLOCKED = ['firestore.googleapis.com', 'identitytoolkit.googleapis.com', 'securetoken.googleapis.com', 'apis.google.com', 'accounts.google.com', '*.firebaseapp.com', '*.web.app'];
const BLOCK_FIREBASE = `--host-resolver-rules=${BLOCKED.map((d) => `MAP ${d} ~NOTFOUND`).join(',')}`;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    channel: process.env.PW_CHANNEL ?? 'msedge',
    launchOptions: { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', BLOCK_FIREBASE] },
    trace: 'off',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 768 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } },
  ],
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !!process.env.PW_REUSE,
    timeout: 240_000,
  },
});
