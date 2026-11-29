import { defineConfig } from 'vitest/config';
import { themeAlias } from './theme.config';

// Test Security Rules (mục 6.2) – cần Firestore Emulator đang chạy: `npm run test:rules` tự bật emulator rồi chạy file này.
export default defineConfig({
  resolve: { alias: themeAlias },
  test: {
    include: ['tests/rules/**/*.test.ts'],
    environment: 'node',
    testTimeout: 30_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});
