# OPFS Explorer — Agent Guide

## What This Is

An educational browser demo of the [Origin Private File System (OPFS)](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system) API. It has two tabs:

1. **File Explorer** — A Finder-like UI for browsing, creating, uploading, downloading, renaming, and deleting files/folders inside the browser's OPFS sandbox.
2. **SQLite + OPFS** — A persistent SQLite database (via WASM) that uses OPFS as its storage backend, demonstrating how OPFS enables client-side databases that survive page reloads.

## Tech Stack

- **Vue 3** with Composition API and `<script setup>`
- **TypeScript** — strict mode enabled
- **Vite** — dev server and bundler
- **pnpm** — package manager
- **@sqlite.org/sqlite-wasm** — SQLite compiled to WASM with OPFS VFS support

No external UI framework (no Tailwind, no component library). Styles are plain CSS with CSS custom properties for light/dark theming.

## Project Structure

```
src/
  components/          # Vue UI components
    Sidebar.vue        # Folder tree + OPFS Root shortcut
    Toolbar.vue        # Actions: up, refresh, new folder/file, upload, view toggle
    Breadcrumbs.vue    # Clickable path navigation
    FileGrid.vue       # Grid + list views for files/folders
    FileIcon.vue       # File-type icons (SVG, colored by extension)
    InfoPanel.vue      # Right-side details + text preview
    SqliteDemo.vue     # SQL query interface + table/schema browser
    TreeNode.vue       # Recursive folder tree node
  composables/
    useFileManager.ts  # Reactive state for the file explorer
  services/
    opfs.ts            # OPFS API wrapper (raw browser API)
    sqlite.ts          # Worker RPC wrapper (Promise-based postMessage)
  workers/
    sqlite.worker.ts   # Web Worker: loads sqlite-wasm, runs SQL, returns results
  App.vue              # Shell with tab switcher (explorer / sqlite)
  main.ts              # Entry point
  style.css            # Global styles, CSS variables, scrollbar theming
```

## Commands

```bash
# Install
pnpm install

# Dev server (required for SQLite; sets COOP/COEP headers)
pnpm dev

# Production build
pnpm build

# Type check only
pnpm vue-tsc --noEmit
```

## Critical Architecture Notes

### OPFS Service (`src/services/opfs.ts`)

- `getRootDirectory()` caches the root handle — OPFS root is per-origin and never changes within a session.
- `createFile()` **converts Blob/File to ArrayBuffer before writing**. Some browsers (Chrome, Safari) do not accept raw `File` objects in `FileSystemWritableFileStream.write()`.
- `renameEntry()` is implemented as copy-then-delete because OPFS has no native rename.
- `uploadToOPFS()` is just a convenience wrapper around `createFile()`.

### SQLite Worker (`src/workers/sqlite.worker.ts`)

Runs in a dedicated Web Worker because OPFS-backed SQLite requires `SharedArrayBuffer`, which needs [Cross-Origin Isolation](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer#security_requirements).

**Key quirks of `@sqlite.org/sqlite-wasm@3.53.0-build1`:**

1. **OPFS detection**: `'opfs' in sqlite3` is **always false** in this version. The OPFS VFS registers and works, but the convenience namespace is not attached. Use `typeof sqlite3.oo1?.OpfsDb === 'function'` instead.
2. **Query results**: Do NOT use the `callback` option of `db.exec()` to collect rows. The callback receives `(row, stmt)` — the second arg is a `Stmt` object, not column names. Use the documented in-place options instead:
   ```js
   db.exec({ sql, bind: params, rowMode: 'array', columnNames: columns, resultRows: rows })
   ```
3. **Diagnostics**: The worker passes `print: () => {}` and `printErr: () => {}` to silence SQLite's verbose logging. If you need to debug, route `printErr` to `console.warn` at least in dev.

### Worker Communication (`src/services/sqlite.ts`)

Simple request/response pattern over `postMessage`:
- Each message gets an auto-increment `id`
- `pending` Map stores `{ resolve, reject }` callbacks keyed by `id`
- Worker posts back `{ id, success, result, error }`
- This avoids the heavier `sqlite3Worker1Promiser` API while keeping types minimal.

### File Upload Flow

The hidden `<input type="file">` lives in `Toolbar.vue`. **Critical**: `FileList` is a live reference tied to the input. You must snapshot files with `Array.from(input.files)` **before** setting `input.value = ''`, or Chrome/Safari will pass an empty list to the upload handler.

## Browser Compatibility

| Feature | Chrome | Safari | Firefox |
|---------|--------|--------|---------|
| OPFS (File Explorer) | 86+ | 15.2+ | 111+ |
| SQLite + OPFS persistence | 86+ | 15.2+ | 111+ |
| `SharedArrayBuffer` (required for SQLite worker) | yes | yes | yes |

The Vite dev server sets `COOP: same-origin` and `COEP: require-corp` headers. For production deployment, these headers must be configured at the server/CDN level or SQLite will silently fall back to in-memory mode (data lost on reload).

## Styling Conventions

- CSS custom properties in `:root` for theming (`--text`, `--bg`, `--accent`, etc.)
- `prefers-color-scheme: dark` media query switches the palette automatically
- No utility classes — components use scoped `<style>` blocks
- `#app` is reset to full viewport (`width: 100%`, `height: 100svh`, `border: none`) because this is an app, not a centered landing page

## State Management

No Pinia, no Vuex. State is plain Vue reactivity:
- `useFileManager()` composable holds file explorer state (path, entries, selection, view mode)
- `SqliteDemo.vue` holds its own local state (query, results, history, active tab)
- Both use standard `ref`/`computed` — no magic, easy to trace

## Testing

End-to-end tests use **Playwright** (`e2e/`), run against the **production build**
via `vite preview` — not the dev server. This is deliberate: every bug found in
this project surfaced only in a real browser, and one (in-memory fallback) only
surfaced in production because COOP/COEP headers were missing. Testing the
preview build keeps the suite honest about that. No jsdom/happy-dom — they stub
out OPFS/Workers/`crossOriginIsolated` and give false confidence.

```bash
pnpm test:e2e        # all engines, headless
pnpm test:e2e:ui     # interactive UI mode
pnpm exec playwright test --project=chromium   # single engine
```

- **Engines**: chromium, firefox, webkit. The upload bug was a Chrome/Safari-vs-
  Firefox divergence, so multi-engine coverage is the point.
- **WebKit caveat**: Playwright's bundled WebKit exposes `navigator.storage.
  getDirectory` but does **not** implement OPFS (`createSyncAccessHandle` is
  missing; file ops throw `UnknownError`). OPFS-dependent specs `test.skip` on
  webkit (see `WEBKIT_NO_OPFS` in `e2e/helpers.ts`). This is a Playwright
  limitation, NOT an app bug — real Safari 15.2+ works. Verify Safari manually
  or via a device cloud. On webkit, only the cross-origin-isolation test runs.
- **Headers**: `vite.config.ts` sets COOP/COEP for BOTH `server` (dev) and
  `preview` (build). The preview block is what lets E2E exercise OPFS at all —
  don't remove it.
- **Isolation**: each Playwright test gets a fresh browser context, so OPFS
  storage starts empty per test (no cross-test bleed, no manual cleanup).

What the suite covers (each maps to a real past bug):
1. `crossOriginIsolated === true` — guards the headers (all engines)
2. SQLite badge reads "OPFS Persisted", not "In-Memory"
3. Seed → reload → tables + rows persist
4. `SELECT` returns correct columns/rows (the `exec` Stmt-vs-columns bug)
5. Upload (single + multiple) lands in the grid AND in OPFS

**Unit/component tests** (not yet present): if added, use Vitest **browser mode**
with the Playwright provider (reuses the Vite config), not jsdom. The pure-logic
surface worth unit-testing is small (e.g. `exec` row-shaping, `listDirectory`
sort order) — most behavior is I/O against browser APIs and belongs in E2E.

## Common Pitfalls

1. **Upload silently fails**: Check that `input.files` is snapshotted before `input.value = ''` is cleared.
2. **SQLite shows "In-Memory"**: Verify `crossOriginIsolated` is `true` in the browser console. If false, the COOP/COEP headers are missing or stripped by a proxy.
3. **SQLite tables appear empty after seed**: Check the worker's `exec()` implementation — if using a callback for rows, the `stmt` vs `columns` bug is likely back.
4. **Build fails with wasm errors**: `@sqlite.org/sqlite-wasm` must be in `optimizeDeps.exclude` in `vite.config.ts`.
