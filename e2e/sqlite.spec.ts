import { test, expect } from '@playwright/test'
import { openApp, openSqliteTab, WEBKIT_NO_OPFS } from './helpers'

test.describe('SQLite + OPFS', () => {
  test('the page is cross-origin isolated', async ({ page }) => {
    // Runs on all engines — no OPFS needed. Guards the COOP/COEP headers: if
    // these regress (as they did in prod), SharedArrayBuffer disappears and the
    // OPFS VFS silently falls back to in-memory.
    await openApp(page)
    expect(await page.evaluate(() => self.crossOriginIsolated)).toBe(true)
  })

  test('uses OPFS persistence, not in-memory', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', WEBKIT_NO_OPFS)
    // Regression for: `'opfs' in sqlite3` always false + missing prod headers.
    await openApp(page)
    await openSqliteTab(page)
    await expect(page.locator('.db-badge')).toHaveText(/OPFS Persisted/)
    await expect(page.locator('.db-badge')).not.toHaveText(/In-Memory/)
  })

  test('seeds tables and rows that survive a reload', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', WEBKIT_NO_OPFS)
    // Persistence is the entire point of the demo. Seeding is automatic on
    // first mount; after a reload the OPFS-backed data must still be there.
    await openApp(page)
    await openSqliteTab(page)

    const tableButtons = page.locator('.table-btn')
    await expect(tableButtons).toHaveText(['projects', 'tasks'])

    await page.reload()
    await openSqliteTab(page)
    await expect(page.locator('.db-badge')).toHaveText(/OPFS Persisted/)
    await expect(tableButtons).toHaveText(['projects', 'tasks'])
  })

  test('a SELECT returns the correct columns and rows', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', WEBKIT_NO_OPFS)
    // Regression for the exec() bug where the callback's 2nd arg (a Stmt, not
    // column names) caused every result set to come back empty.
    await openApp(page)
    await openSqliteTab(page)
    await expect(page.locator('.table-btn')).toHaveText(['projects', 'tasks'])

    await page.locator('.query-input').fill('SELECT id, name, status FROM projects ORDER BY id')
    await page.getByRole('button', { name: 'Run Query' }).click()

    await expect(page.locator('.results th')).toHaveText(['id', 'name', 'status'])
    await expect(page.locator('.result-meta')).toHaveText(/3 rows/)
    const firstRow = page.locator('.results tbody tr').first().locator('td')
    await expect(firstRow).toHaveText(['1', 'OPFS Explorer', 'active'])
  })
})
