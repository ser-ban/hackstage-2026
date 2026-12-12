import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export const alias = {
  '@shared': here('./shared'),
  '@': here('./web/src'),
};

export default defineConfig({
  // Pre-bundle the visual's package so the first dev load does not reload the page.
  optimizeDeps: { include: ['thinking-orbs', 'thinking-orbs/engine'] },
  root: 'web',
  plugins: [react()],
  resolve: { alias },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/api': 'http://localhost:8787' },
  },
  build: { outDir: 'dist', emptyOutDir: true },
  test: {
    root: here('.'),
    include: ['shared/**/*.test.ts', 'server/**/*.test.ts', 'scripts/**/*.test.ts', 'web/src/**/*.test.{ts,tsx}'],
    environment: 'node',
    passWithNoTests: true,
  },
});
