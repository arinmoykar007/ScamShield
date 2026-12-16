import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
      exclude: ['**/node_modules/**', '**/dist/**', '**/tests/browser/**'],
      setupFiles: ['./src/test/setup.ts'],
      // Keep Vitest's default per-file isolation.
      restoreMocks: true,
    },
  }),
);
