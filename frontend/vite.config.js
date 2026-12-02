import { defineConfig } from 'vite';

const proxy = {
  '/api': 'http://127.0.0.1:8080',
  '/health': 'http://127.0.0.1:8080',
  '/ready': 'http://127.0.0.1:8080',
};

export default defineConfig({
  // Only imported, built assets are public. No automatic copy of arbitrary files.
  publicDir: false,
  build: { outDir: 'dist', assetsDir: 'assets', sourcemap: false, manifest: false },
  server: { host: 'localhost', port: 3000, strictPort: true, proxy },
  preview: { host: 'localhost', port: 3000, strictPort: true, proxy },
});
