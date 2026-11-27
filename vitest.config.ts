import { defineConfig } from 'vitest/config';

// Unit test cho logic thuần (src/core/**) và script (scripts/**). Không phụ thuộc Phaser.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
