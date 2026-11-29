import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@bharatsahay/shared': path.resolve(__dirname, '../../packages/shared/src'),
      '@bharatsahay/config': path.resolve(__dirname, '../../packages/config/src'),
      '@bharatsahay/validation': path.resolve(__dirname, '../../packages/validation/src'),
    },
  },
  server: {
    port: 3000,
    host: true,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/tests/setup.ts',
  },
});
