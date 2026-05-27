import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  base: '/opfs/',
  plugins: [vue()],
  // Cross-Origin Isolation is required for SharedArrayBuffer (SQLite OPFS VFS).
  // Both dev AND preview must send these — `preview` mirrors the production
  // build, so E2E tests (and `pnpm preview`) get the same isolation as prod.
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  preview: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  optimizeDeps: {
    exclude: ['@sqlite.org/sqlite-wasm'],
  },
})
