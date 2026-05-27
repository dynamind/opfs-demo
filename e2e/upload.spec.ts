import { test, expect } from '@playwright/test'
import { openApp, WEBKIT_NO_OPFS } from './helpers'

test.describe('File upload', () => {
  test('uploads a file into OPFS and shows it in the grid', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', WEBKIT_NO_OPFS)
    // Regression for the Chrome/Safari upload no-op: the live FileList was
    // emptied by `input.value = ''` before the async upload read it. This
    // failed in Chromium/WebKit but passed in Firefox — hence all three engines.
    await openApp(page)

    // The <input type=file> is hidden and click-triggered; setInputFiles drives
    // it directly and fires the change event, exactly like a real selection.
    await page.locator('input[type="file"]').setInputFiles({
      name: 'upload-test.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('hello opfs upload test\n'),
    })

    // It must appear in the UI...
    await expect(page.locator('.file-name', { hasText: 'upload-test.txt' })).toBeVisible()

    // ...and actually be written to OPFS (the authoritative check).
    const bytes = await page.evaluate(async () => {
      const root = await navigator.storage.getDirectory()
      const handle = await root.getFileHandle('upload-test.txt')
      const file = await handle.getFile()
      return file.size
    })
    expect(bytes).toBe(23) // "hello opfs upload test\n"
  })

  test('uploads multiple files at once', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', WEBKIT_NO_OPFS)
    await openApp(page)

    await page.locator('input[type="file"]').setInputFiles([
      { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('aaa') },
      { name: 'b.txt', mimeType: 'text/plain', buffer: Buffer.from('bbbb') },
    ])

    await expect(page.locator('.file-name', { hasText: 'a.txt' })).toBeVisible()
    await expect(page.locator('.file-name', { hasText: 'b.txt' })).toBeVisible()
  })
})
