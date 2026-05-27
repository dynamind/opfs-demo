<script setup lang="ts">
import { ref } from 'vue'
import { useFileManager } from './composables/useFileManager'
import { getRootDirectory, createDirectory, createFile } from './services/opfs'
import Sidebar from './components/Sidebar.vue'
import Toolbar from './components/Toolbar.vue'
import Breadcrumbs from './components/Breadcrumbs.vue'
import FileGrid from './components/FileGrid.vue'
import InfoPanel from './components/InfoPanel.vue'
import SqliteDemo from './components/SqliteDemo.vue'
import type { FileSystemEntry } from './services/opfs'

const activeView = ref<'explorer' | 'sqlite'>('explorer')
const fm = useFileManager()

const showRenameModal = ref(false)
const renameTarget = ref<FileSystemEntry | null>(null)
const renameValue = ref('')

function onOpen(entry: FileSystemEntry) {
  if (entry.kind === 'directory') {
    fm.navigateInto(entry)
  } else {
    fm.downloadFile(entry)
  }
}

function onDelete(entry: FileSystemEntry) {
  if (confirm(`Are you sure you want to delete "${entry.name}"?`)) {
    fm.removeEntry(entry.name, entry.kind)
  }
}

function onRename(entry: FileSystemEntry) {
  renameTarget.value = entry
  renameValue.value = entry.name
  showRenameModal.value = true
}

function confirmRename() {
  if (renameTarget.value && renameValue.value.trim() && renameValue.value !== renameTarget.value.name) {
    fm.rename(renameTarget.value.name, renameValue.value.trim())
  }
  showRenameModal.value = false
  renameTarget.value = null
}

async function seedDemoData() {
  const root = await getRootDirectory()
  const docs = await createDirectory(root, 'Documents')
  const pics = await createDirectory(root, 'Pictures')
  await createDirectory(root, 'Music')
  await createFile(docs, 'hello.txt', 'Hello from OPFS!\n\nThis file is stored entirely in the browser using the Origin Private File System API.')
  await createFile(docs, 'notes.md', '# Project Notes\n\n- OPFS is fast because it operates directly on disk\n- Files are private to the origin\n- Great for WASM-based databases like SQLite\n')
  await createFile(docs, 'data.json', JSON.stringify({ demo: true, created: new Date().toISOString(), features: ['persistent', 'private', 'fast'] }, null, 2))
  await createFile(pics, 'readme.txt', 'This folder could contain images stored in OPFS.')
  // Navigate to root so user sees the seeded data regardless of current location
  await fm.navigateTo([])
}
</script>

<template>
  <div class="app-layout">
    <header class="app-header">
      <div class="logo">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
          <path d="M19.5 21a3 3 0 003-3v-4.5a3 3 0 00-3-3h-15a3 3 0 00-3 3V18a3 3 0 003 3h15zM1.5 10.146V6a3 3 0 013-3h5.379a2.25 2.25 0 011.59.659l2.122 2.121c.14.141.331.22.53.22H19.5a3 3 0 013 3v1.146A4.483 4.483 0 0019.5 9h-15a4.483 4.483 0 00-3 1.146z" />
        </svg>
        <h1>OPFS Explorer</h1>
      </div>
      <nav class="view-tabs">
        <button
          class="view-tab"
          :class="{ active: activeView === 'explorer' }"
          @click="activeView = 'explorer'"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
            <path d="M19.5 21a3 3 0 003-3v-4.5a3 3 0 00-3-3h-15a3 3 0 00-3 3V18a3 3 0 003 3h15zM1.5 10.146V6a3 3 0 013-3h5.379a2.25 2.25 0 011.59.659l2.122 2.121c.14.141.331.22.53.22H19.5a3 3 0 013 3v1.146A4.483 4.483 0 0019.5 9h-15a4.483 4.483 0 00-3 1.146z" />
          </svg>
          File Explorer
        </button>
        <button
          class="view-tab"
          :class="{ active: activeView === 'sqlite' }"
          @click="activeView = 'sqlite'"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
            <path fill-rule="evenodd" d="M1.5 5.625c0-1.036.84-1.875 1.875-1.875h17.25c1.035 0 1.875.84 1.875 1.875v12.75c0 1.035-.84 1.875-1.875 1.875H3.375A1.875 1.875 0 011.5 18.375V5.625zM3 5.625v12.75a.375.375 0 00.375.375h17.25a.375.375 0 00.375-.375V5.625a.375.375 0 00-.375-.375H3.375a.375.375 0 00-.375.375zM9.75 8.625a.75.75 0 000 1.5h6a.75.75 0 000-1.5h-6zm-.75 3.75a.75.75 0 01.75-.75h6a.75.75 0 010 1.5h-6a.75.75 0 01-.75-.75zM9.75 15.375a.75.75 0 000 1.5h6a.75.75 0 000-1.5h-6z" clip-rule="evenodd" />
          </svg>
          SQLite + OPFS
        </button>
      </nav>
      <div class="header-actions">
        <button v-if="activeView === 'explorer'" class="btn btn-primary" @click="seedDemoData" title="Create sample folders and files">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
            <path fill-rule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 9a.75.75 0 00-1.5 0v2.25H9a.75.75 0 000 1.5h2.25V15a.75.75 0 001.5 0v-2.25H15a.75.75 0 000-1.5h-2.25V9z" clip-rule="evenodd" />
          </svg>
          Seed Demo Data
        </button>
        <div class="subtitle">Origin Private File System Demo</div>
      </div>
    </header>

    <div class="app-body">
      <template v-if="activeView === 'explorer'">
        <Sidebar @navigate="fm.navigateTo" />

        <main class="main-content">
          <Toolbar
            :can-go-up="!fm.isRoot.value"
            :view-mode="fm.viewMode.value"
            @go-up="fm.navigateUp"
            @refresh="fm.refresh"
            @new-folder="fm.addFolder"
            @new-file="fm.addTextFile"
            @upload="fm.uploadFiles"
            @toggle-view="fm.viewMode.value = fm.viewMode.value === 'grid' ? 'list' : 'grid'"
          />
          <Breadcrumbs :path="fm.currentPath.value" @navigate="fm.navigateToIndex" />

          <div v-if="fm.error.value" class="error-banner">
            <span>{{ fm.error.value }}</span>
            <button @click="fm.error.value = null">&times;</button>
          </div>

          <FileGrid
            :entries="fm.entries.value"
            :selected="fm.selectedEntry.value"
            :view-mode="fm.viewMode.value"
            @select="fm.selectedEntry.value = $event"
            @open="onOpen"
            @delete="onDelete"
            @rename="onRename"
            @download="fm.downloadFile"
          />
        </main>

        <InfoPanel :entry="fm.selectedEntry.value" />
      </template>

      <SqliteDemo v-else style="flex: 1;" />
    </div>

    <!-- Rename Modal -->
    <div v-if="showRenameModal" class="modal-overlay" @click.self="showRenameModal = false">
      <div class="modal">
        <h3>Rename</h3>
        <input v-model="renameValue" @keyup.enter="confirmRename" placeholder="New name" />
        <div class="modal-actions">
          <button class="btn" @click="showRenameModal = false">Cancel</button>
          <button class="btn btn-primary" @click="confirmRename">Rename</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
.app-layout {
  display: flex;
  flex-direction: column;
  height: 100svh;
  width: 100%;
  max-width: none;
  margin: 0;
  text-align: left;
  border: none;
}
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--bg);
  flex-shrink: 0;
  gap: 16px;
}
.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.logo h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}
.logo svg {
  color: var(--accent);
}
.view-tabs {
  display: flex;
  gap: 4px;
  flex: 1;
  justify-content: center;
}
.view-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
}
.view-tab:hover {
  background: var(--accent-bg);
  color: var(--text-h);
}
.view-tab.active {
  background: var(--accent-bg);
  color: var(--accent);
  border-color: var(--accent-border);
  font-weight: 500;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.subtitle {
  font-size: 12px;
  color: var(--text);
  opacity: 0.7;
}
.app-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}
.main-content {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
}
.error-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  background: rgba(239, 68, 68, 0.1);
  color: #ef4444;
  font-size: 13px;
  flex-shrink: 0;
}
.error-banner button {
  background: transparent;
  border: none;
  color: inherit;
  font-size: 18px;
  cursor: pointer;
  line-height: 1;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}
.modal {
  background: var(--bg);
  border-radius: 12px;
  padding: 24px;
  width: 320px;
  box-shadow: var(--shadow);
}
.modal h3 {
  margin: 0 0 16px;
  font-size: 16px;
  color: var(--text-h);
}
.modal input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg);
  color: var(--text-h);
  font-size: 14px;
  box-sizing: border-box;
  margin-bottom: 16px;
}
.modal input:focus {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text-h);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
}
.btn:hover {
  background: var(--accent-bg);
  border-color: var(--accent-border);
}
.btn-primary {
  background: var(--accent);
  color: white;
  border-color: var(--accent);
}
.btn-primary:hover {
  opacity: 0.9;
}
</style>
