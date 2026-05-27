# OPFS Explorer

An educational demo of the [Origin Private File System (OPFS)](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system) with a Finder/Explorer-like interface and a SQLite WASM integration.

## Features

### File Explorer
- **Finder-like UI** with sidebar, breadcrumbs, grid/list views, and an info panel
- **Navigate** folders with click or double-click
- **Create** new folders and text files
- **Upload** files from your computer into OPFS
- **Download** files from OPFS to your computer
- **Rename** and **delete** files and folders
- **Preview** text files directly in the info panel
- **Seed demo data** to quickly populate the file system

### SQLite + OPFS Demo
- **Persistent SQLite** database running entirely in the browser via WASM
- **OPFS-backed storage** — data survives page reloads
- **SQL query interface** with history
- **Table browser** with schema and data views
- **Sample data** pre-loaded for exploration

## Why OPFS?

The Origin Private File System is a modern browser API that provides:

- **Direct disk access** — much faster than IndexedDB for large files
- **Private to the origin** — completely isolated from the regular file system
- **Ideal for WASM** — enables persistent storage for compiled modules like SQLite
- **Synchronous access** from Web Workers via `createSyncAccessHandle()`

## Tech Stack

- [Vue 3](https://vuejs.org/) + TypeScript + Composition API
- [Vite](https://vitejs.dev/)
- [pnpm](https://pnpm.io/)
- [@sqlite.org/sqlite-wasm](https://www.npmjs.com/package/@sqlite.org/sqlite-wasm)

## Getting Started

```bash
# Install dependencies
pnpm install

# Start the dev server
pnpm dev
```

> **Note:** The SQLite + OPFS demo requires [Cross-Origin Isolation](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer#security_requirements) headers. The Vite dev server is already configured with the necessary `COOP` and `COEP` headers.

## Building

```bash
pnpm build
```

## Browser Compatibility

OPFS is supported in:
- Chrome/Edge 86+
- Firefox 111+
- Safari 15.2+

The SQLite WASM worker requires a browser that supports:
- `SharedArrayBuffer`
- Cross-Origin Isolation (or a local development environment)

## Project Structure

```
src/
  components/
    Breadcrumbs.vue      # Path navigation bar
    FileGrid.vue         # File/folder grid and list views
    FileIcon.vue         # File type icons
    InfoPanel.vue        # Right-side details panel
    Sidebar.vue          # Left navigation sidebar
    SqliteDemo.vue       # SQLite WASM demo page
    Toolbar.vue          # Action toolbar
    TreeNode.vue         # Recursive folder tree
  composables/
    useFileManager.ts    # File manager state logic
  services/
    opfs.ts              # OPFS API wrapper
    sqlite.ts            # SQLite worker communication
  workers/
    sqlite.worker.ts     # SQLite Web Worker with OPFS
  App.vue                # Main app shell with tabs
  main.ts                # Entry point
  style.css              # Global styles
```

## Learn More

- [MDN: Origin Private File System](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system)
- [SQLite Wasm Documentation](https://sqlite.org/wasm/doc/trunk/index.md)
- [File System Access API](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API)
