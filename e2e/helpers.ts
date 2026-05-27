import { expect, type Page } from '@playwright/test'

/** The app is served under Vite's `base: '/opfs/'`. */
export const APP_PATH = '/opfs/'

/**
 * Playwright's bundled WebKit exposes `navigator.storage.getDirectory` but does
 * NOT implement OPFS — `createSyncAccessHandle` is absent and file operations
 * throw "UnknownError". This is a limitation of Playwright's WebKit build, NOT
 * of the app: real Safari 15.2+ supports OPFS (and prod is verified there).
 * Playwright cannot drive real Safari, so OPFS-dependent specs skip on webkit.
 * To cover real Safari, run these flows manually or via a device cloud.
 */
export const WEBKIT_NO_OPFS =
  'Playwright WebKit lacks OPFS (createSyncAccessHandle); real Safari supports it. Test manually.'

/** Load the app fresh. Each Playwright test gets an isolated browser context,
 *  so OPFS storage starts empty — no cross-test bleed. */
export async function openApp(page: Page) {
  await page.goto(APP_PATH)
  await expect(page.getByRole('heading', { name: 'OPFS Explorer' })).toBeVisible()
}

/** Switch to the SQLite tab and wait for the worker to finish initializing
 *  (the DB badge only renders once `initDb()` resolves). */
export async function openSqliteTab(page: Page) {
  await page.getByRole('button', { name: 'SQLite + OPFS' }).click()
  await expect(page.locator('.db-badge')).toBeVisible()
}
