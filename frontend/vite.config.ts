import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  // Cache the word list and its runtime separately from frequently changed UI code.
  // Both remain static imports so switching languages never requires a later fetch.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'localization',
              test: /[\\/](?:src[\\/]locales[\\/]messages\.ts$|node_modules[\\/]i18next[\\/])/,
            },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'live-integration',
      apply: (_, env) => env.mode === 'live',
      config() {
        return { server: { strictPort: true, proxy: { '/api/v1': 'http://127.0.0.1:4000' } } };
      },
      // Production preloads component styles before the entry stylesheet.
      transformIndexHtml() {
        return [
          {
            tag: 'style',
            children: '@layer theme, base, components, utilities;',
            injectTo: 'head-prepend' as const,
          },
        ];
      },
    },
  ],
});
