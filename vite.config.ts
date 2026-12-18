/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// `--mode hash` produces a build that uses hash-based routing and relative asset
// paths, for hosts that cannot rewrite unknown paths to index.html.
// VITE_BASE sets the sub-path for hosts like GitHub Pages (e.g. "/smiteforge/").
export default defineConfig(({ mode }) => ({
  base: mode === 'hash' ? './' : process.env.VITE_BASE || '/',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: mode === 'hash' ? 'dist-hash' : 'dist',
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
            { name: 'data', test: /src[\\/]data[\\/](?!played-builds)[^\\/]*\.json/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
}));
