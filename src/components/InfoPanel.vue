<script setup lang="ts">
import { ref, watch } from 'vue'
import FileIcon from './FileIcon.vue'
import type { FileSystemEntry } from '../services/opfs'
import { getFilePreview } from '../services/opfs'

const props = defineProps<{
  entry: FileSystemEntry | null
}>()

const preview = ref<string | null>(null)
const loadingPreview = ref(false)

watch(() => props.entry, async (entry) => {
  if (!entry || entry.kind !== 'file') {
    preview.value = null
    return
  }
  loadingPreview.value = true
  preview.value = await getFilePreview(entry)
  loadingPreview.value = false
}, { immediate: true })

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
  <aside class="info-panel">
    <template v-if="entry">
      <div class="info-header">
        <FileIcon :kind="entry.kind" :name="entry.name" :size="entry.size" />
        <h3 class="info-name" :title="entry.name">{{ entry.name }}</h3>
      </div>

      <div class="info-section">
        <h4>Info</h4>
        <div class="info-row">
          <span class="info-label">Kind</span>
          <span class="info-value">{{ entry.kind === 'directory' ? 'Folder' : 'File' }}</span>
        </div>
        <div v-if="entry.size != null" class="info-row">
          <span class="info-label">Size</span>
          <span class="info-value">{{ formatSize(entry.size) }}</span>
        </div>
        <div v-if="entry.lastModified" class="info-row">
          <span class="info-label">Modified</span>
          <span class="info-value">{{ formatDate(entry.lastModified) }}</span>
        </div>
      </div>

      <div v-if="entry.kind === 'file' && preview !== null" class="info-section">
        <h4>Preview</h4>
        <pre class="preview">{{ preview }}</pre>
      </div>
      <div v-else-if="entry.kind === 'file' && loadingPreview" class="info-section">
        <h4>Preview</h4>
        <p class="preview-hint">Loading preview...</p>
      </div>
      <div v-else-if="entry.kind === 'file'" class="info-section">
        <h4>Preview</h4>
        <p class="preview-hint">Binary file — preview not available</p>
      </div>
    </template>
    <div v-else class="info-empty">
      <p>Select an item to see details</p>
    </div>
  </aside>
</template>

<style scoped>
.info-panel {
  width: 240px;
  min-width: 240px;
  border-left: 1px solid var(--border);
  padding: 16px;
  overflow-y: auto;
  background: rgba(0,0,0,0.02);
}
.info-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}
.info-name {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  text-align: center;
  word-break: break-word;
  max-width: 100%;
}
.info-section {
  margin-bottom: 16px;
}
.info-section h4 {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--text);
  opacity: 0.7;
  letter-spacing: 0.5px;
}
.info-row {
  display: flex;
  justify-content: space-between;
  padding: 4px 0;
  font-size: 12px;
}
.info-label {
  color: var(--text);
  opacity: 0.7;
}
.info-value {
  color: var(--text-h);
  text-align: right;
  word-break: break-word;
  max-width: 60%;
}
.preview {
  background: var(--code-bg);
  border-radius: 6px;
  padding: 8px;
  font-size: 11px;
  font-family: var(--mono);
  line-height: 1.4;
  overflow: auto;
  max-height: 300px;
  white-space: pre-wrap;
  word-break: break-word;
  margin: 0;
  color: var(--text-h);
}
.preview-hint {
  font-size: 12px;
  color: var(--text);
  opacity: 0.6;
  font-style: italic;
}
.info-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--text);
  opacity: 0.5;
  font-size: 13px;
}
</style>
