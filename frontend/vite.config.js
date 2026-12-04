import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const root = fileURLToPath(new URL('.', import.meta.url));
const entry = fileURLToPath(new URL('./index.html', import.meta.url));
const qrLicense = readFileSync(new URL('./src/vendor/qrcode.LICENSE', import.meta.url), 'utf8').trim();

const proxy = {
  '/api': 'http://127.0.0.1:8080',
  '/health': 'http://127.0.0.1:8080',
  '/ready': 'http://127.0.0.1:8080',
};

export default defineConfig({
  root,
  // Browser configuration is static and same-origin. Do not expose custom
  // environment variables through import.meta.env (Vite built-ins remain).
  envPrefix: [],
  resolve: { alias: { '~': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Only imported, built assets are public. No automatic copy of arbitrary files.
  publicDir: false,
  esbuild: { legalComments: 'inline' },
  build: {
    outDir: 'dist', assetsDir: 'assets', sourcemap: false, manifest: false,
    // The developer showcase is served by Vite dev only, never a build entry.
    rollupOptions: {
      input: entry,
      output: {
        // Preserve the complete vendored MIT notice in the chunk that ships it.
        banner: chunk => chunk.moduleIds.some(id =>
          id.replaceAll('\\', '/').endsWith('/src/vendor/qrcode.mjs'))
          ? '/*! @license\n' + qrLicense + '\n*/'
          : '',
      },
    },
  },
  server: {
    host: 'localhost', port: 3000, strictPort: true, proxy,
    // Do not extend development file serving to the parent repository.
    fs: { strict: true, allow: [root] },
  },
  preview: { host: 'localhost', port: 3000, strictPort: true, proxy },
});
