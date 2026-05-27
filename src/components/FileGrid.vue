<script setup lang="ts">
import { ref } from 'vue'
import FileIcon from './FileIcon.vue'
import type { FileSystemEntry } from '../services/opfs'

const props = defineProps<{
  entries: FileSystemEntry[]
  selected: FileSystemEntry | null
  viewMode: 'grid' | 'list'
}>()

const emit = defineEmits<{
  select: [entry: FileSystemEntry]
  open: [entry: FileSystemEntry]
  delete: [entry: FileSystemEntry]
  rename: [entry: FileSystemEntry]
  download: [entry: FileSystemEntry]
}>()

const contextMenu = ref<{ x: number; y: number; entry: FileSystemEntry } | null>(null)

function onContextMenu(e: MouseEvent, entry: FileSystemEntry) {
  e.preventDefault()
  e.stopPropagation()
  contextMenu.value = { x: e.clientX, y: e.clientY, entry }
}

function closeContextMenu() {
  contextMenu.value = null
}

function formatSize(bytes?: number): string {
  if (bytes == null) return '--'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(ts?: number): string {
  if (ts == null) return '--'
  return new Date(ts).toLocaleString()
}
</script>

<template>
  <div class="file-grid-container" @click="closeContextMenu">
    <div v-if="entries.length === 0" class="empty-state">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="48" height="48">
        <path fill-rule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm8.706-1.442c1.146-.573 2.437.463 2.126 1.706l-.709 2.836.042-.024a1 1 0 00.968-1.736l.002-.001-.709-2.836c-.318-1.272-1.73-1.994-2.95-1.534a1 1 0 00-.723.961v.001zm-3.245 4.52a1 1 0 001.342-.449l.042-.091a1 1 0 00-1.79-.896l-.042.091a1 1 0 00.448 1.345zm2.182-6.702a.75.75 0 011.06 0l.008.009a.75.75 0 00.53.22h.002a.75.75 0 00.53-1.28l-.008-.008a2.25 2.25 0 00-3.182 0l-.008.008a.75.75 0 001.06 1.06l.008-.009z" clip-rule="evenodd" />
      </svg>
      <p>This folder is empty</p>
      <p class="hint">Upload files or create a new folder to get started</p>
    </div>

    <div v-else-if="viewMode === 'grid'" class="file-grid">
      <div
        v-for="entry in entries"
        :key="entry.name"
        class="file-card"
        :class="{ selected: selected?.name === entry.name }"
        @click="emit('select', entry)"
        @dblclick="emit('open', entry)"
        @contextmenu="onContextMenu($event, entry)"
      >
        <FileIcon :kind="entry.kind" :name="entry.name" :size="entry.size" />
        <span class="file-name" :title="entry.name">{{ entry.name }}</span>
      </div>
    </div>

    <div v-else class="file-list">
      <div class="file-list-header">
        <span class="col-name">Name</span>
        <span class="col-size">Size</span>
        <span class="col-date">Modified</span>
      </div>
      <div
        v-for="entry in entries"
        :key="entry.name"
        class="file-row"
        :class="{ selected: selected?.name === entry.name }"
        @click="emit('select', entry)"
        @dblclick="emit('open', entry)"
        @contextmenu="onContextMenu($event, entry)"
      >
        <span class="col-name">
          <FileIcon :kind="entry.kind" :name="entry.name" :size="entry.size" style="width: 20px; height: 20px;" />
          <span :title="entry.name">{{ entry.name }}</span>
        </span>
        <span class="col-size">{{ formatSize(entry.size) }}</span>
        <span class="col-date">{{ formatDate(entry.lastModified) }}</span>
      </div>
    </div>

    <!-- Context Menu -->
    <div
      v-if="contextMenu"
      class="context-menu"
      :style="{ top: contextMenu.y + 'px', left: contextMenu.x + 'px' }"
    >
      <button v-if="contextMenu.entry.kind === 'file'" @click="emit('download', contextMenu.entry); closeContextMenu()">
        Download
      </button>
      <button @click="emit('rename', contextMenu.entry); closeContextMenu()">
        Rename
      </button>
      <button class="danger" @click="emit('delete', contextMenu.entry); closeContextMenu()">
        Delete
      </button>
    </div>
  </div>
</template>

<style scoped>
.file-grid-container {
  flex: 1;
  overflow: auto;
  padding: 16px;
  position: relative;
}
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--text);
  opacity: 0.6;
  gap: 8px;
}
.empty-state .hint {
  font-size: 13px;
  opacity: 0.7;
}

.file-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 12px;
}
.file-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 12px 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s;
  user-select: none;
}
.file-card:hover {
  background: var(--accent-bg);
}
.file-card.selected {
  background: var(--accent-bg);
  outline: 2px solid var(--accent-border);
}
.file-name {
  font-size: 12px;
  text-align: center;
  word-break: break-word;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.file-list {
  display: flex;
  flex-direction: column;
}
.file-list-header {
  display: grid;
  grid-template-columns: 2fr 100px 180px;
  gap: 12px;
  padding: 8px 12px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  background: var(--bg);
}
.file-row {
  display: grid;
  grid-template-columns: 2fr 100px 180px;
  gap: 12px;
  padding: 8px 12px;
  align-items: center;
  font-size: 13px;
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.15s;
}
.file-row:hover {
  background: var(--accent-bg);
}
.file-row.selected {
  background: var(--accent-bg);
}
.col-name {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow: hidden;
}
.col-name span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.col-size, .col-date {
  color: var(--text);
  font-size: 12px;
}

.context-menu {
  position: fixed;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  box-shadow: var(--shadow);
  padding: 4px;
  z-index: 50;
  min-width: 140px;
}
.context-menu button {
  display: block;
  width: 100%;
  text-align: left;
  padding: 8px 12px;
  border: none;
  background: transparent;
  color: var(--text-h);
  font-size: 13px;
  cursor: pointer;
  border-radius: 4px;
}
.context-menu button:hover {
  background: var(--accent-bg);
}
.context-menu button.danger {
  color: #ef4444;
}
.context-menu button.danger:hover {
  background: rgba(239, 68, 68, 0.1);
}
</style>
