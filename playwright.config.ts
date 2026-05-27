import { defineConfig, devices } from '@playwright/test'

/**
 * E2E tests run against the PRODUCTION build via `vite preview`, not the dev
 * server — this is deliberate. The bugs this suite guards against (SQLite
 * falling back to in-memory, the file-upload no-op) only surface in a real
 * browser, and one of them only surfaced in production because the COOP/COEP
 * headers were missing. Testing the preview build keeps us honest about that.
 *
 * `vite preview` serves under the configured `base` (/opfs/), so baseURL
 * includes it. Tests across Chromium, WebKit (Safari engine), and Firefox
 * because the upload bug was a Chrome/Safari-vs-Firefox divergence.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    // Origin only; tests navigate to the /opfs/ base path explicitly.
    baseURL: 'http://localhost:4173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
  webServer: {
    command: 'pnpm build && pnpm preview --port 4173 --strictPort',
    url: 'http://localhost:4173/opfs/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
