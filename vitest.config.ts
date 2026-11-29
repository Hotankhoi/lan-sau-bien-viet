import { defineConfig } from 'vitest/config';
import { themeAlias } from './theme.config';

// Unit test cho logic thuần (src/core/**) và script (scripts/**). Không phụ thuộc Phaser.
export default defineConfig({
  resolve: { alias: themeAlias },
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
