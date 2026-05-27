<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  canGoUp: boolean
  viewMode: 'grid' | 'list'
}>()

const emit = defineEmits<{
  goUp: []
  refresh: []
  newFolder: [name: string]
  newFile: [name: string]
  upload: [files: File[]]
  toggleView: []
}>()

const showNewFolder = ref(false)
const showNewFile = ref(false)
const newFolderName = ref('New Folder')
const newFileName = ref('new-file.txt')
const fileInput = ref<HTMLInputElement | null>(null)

function confirmNewFolder() {
  if (newFolderName.value.trim()) {
    emit('newFolder', newFolderName.value.trim())
    newFolderName.value = 'New Folder'
    showNewFolder.value = false
  }
}

function confirmNewFile() {
  if (newFileName.value.trim()) {
    emit('newFile', newFileName.value.trim())
    newFileName.value = 'new-file.txt'
    showNewFile.value = false
  }
}

function triggerUpload() {
  fileInput.value?.click()
}

function onFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files && input.files.length > 0) {
    // Snapshot into a plain array first: the FileList is live and tied to the
    // input, so resetting input.value below empties it before the async upload
    // (which awaits) gets a chance to read it (no-op in Chrome/Safari).
    const files = Array.from(input.files)
    input.value = ''
    emit('upload', files)
  }
}
</script>

<template>
  <div class="toolbar">
    <div class="toolbar-group">
      <button class="btn" :disabled="!canGoUp" @click="emit('goUp')" title="Go Up">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path fill-rule="evenodd" d="M11.47 2.47a.75.75 0 011.06 0l7.5 7.5a.75.75 0 11-1.06 1.06l-6.22-6.22V21a.75.75 0 01-1.5 0V4.81l-6.22 6.22a.75.75 0 11-1.06-1.06l7.5-7.5z" clip-rule="evenodd" />
        </svg>
      </button>
      <button class="btn" @click="emit('refresh')" title="Refresh">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path fill-rule="evenodd" d="M4.755 10.059a7.5 7.5 0 0112.548-3.364l1.903 1.903h-3.183a.75.75 0 100 1.5h4.992a.75.75 0 00.75-.75V4.356a.75.75 0 00-1.5 0v3.18l-1.9-1.9A9 9 0 003.306 9.67a.75.75 0 101.45.388zm15.408 3.352a.75.75 0 00-.919.53 7.5 7.5 0 01-12.548 3.364l-1.902-1.903h3.183a.75.75 0 000-1.5H2.984a.75.75 0 00-.75.75v4.992a.75.75 0 001.5 0v-3.18l1.9 1.9a9 9 0 0015.059-4.035.75.75 0 00-.53-.918z" clip-rule="evenodd" />
        </svg>
      </button>
    </div>

    <div class="toolbar-group">
      <button class="btn btn-primary" @click="showNewFolder = true" title="New Folder">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path fill-rule="evenodd" d="M19.5 21a3 3 0 003-3v-4.5a3 3 0 00-3-3h-15a3 3 0 00-3 3V18a3 3 0 003 3h15zM1.5 10.146V6a3 3 0 013-3h5.379a2.25 2.25 0 011.59.659l2.122 2.121c.14.141.331.22.53.22H19.5a3 3 0 013 3v1.146A4.483 4.483 0 0019.5 9h-15a4.483 4.483 0 00-3 1.146z" clip-rule="evenodd" />
        </svg>
        <span>New Folder</span>
      </button>
      <button class="btn btn-primary" @click="showNewFile = true" title="New File">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path fill-rule="evenodd" d="M5.625 1.5H9a3.75 3.75 0 013.75 3.75v1.875c0 1.036.84 1.875 1.875 1.875H16.5a3.75 3.75 0 013.75 3.75v7.875c0 1.035-.84 1.875-1.875 1.875H5.625a1.875 1.875 0 01-1.875-1.875V3.375c0-1.036.84-1.875 1.875-1.875zM12.75 12.75a.75.75 0 00-1.5 0v2.25H9a.75.75 0 000 1.5h2.25v2.25a.75.75 0 001.5 0v-2.25H15a.75.75 0 000-1.5h-2.25v-2.25z" clip-rule="evenodd" />
        </svg>
        <span>New File</span>
      </button>
      <button class="btn btn-primary" @click="triggerUpload" title="Upload">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path fill-rule="evenodd" d="M11.47 2.47a.75.75 0 011.06 0l4.5 4.5a.75.75 0 01-1.06 1.06l-3.22-3.22V16.5a.75.75 0 01-1.5 0V4.81L8.03 8.03a.75.75 0 01-1.06-1.06l4.5-4.5zM3 15.75a.75.75 0 01.75.75v2.25a1.5 1.5 0 001.5 1.5h13.5a1.5 1.5 0 001.5-1.5V16.5a.75.75 0 011.5 0v2.25a3 3 0 01-3 3H5.25a3 3 0 01-3-3V16.5a.75.75 0 01.75-.75z" clip-rule="evenodd" />
        </svg>
        <span>Upload</span>
      </button>
      <input ref="fileInput" type="file" multiple style="display: none" @change="onFileSelect" />
    </div>

    <div class="toolbar-group" style="margin-left: auto;">
      <button class="btn" @click="emit('toggleView')" :title="viewMode === 'grid' ? 'List View' : 'Grid View'">
        <svg v-if="viewMode === 'grid'" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path fill-rule="evenodd" d="M2.625 6.75a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0zm4.875 0A.75.75 0 018.25 6h10.5a.75.75 0 010 1.5H8.25a.75.75 0 01-.75-.75zM2.625 12a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0zm4.875 0a.75.75 0 01.75-.75h10.5a.75.75 0 010 1.5H8.25a.75.75 0 01-.75-.75zM2.625 17.25a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0zm4.875 0a.75.75 0 01.75-.75h10.5a.75.75 0 010 1.5H8.25a.75.75 0 01-.75-.75z" clip-rule="evenodd" />
        </svg>
        <svg v-else xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path fill-rule="evenodd" d="M1.5 5.625c0-1.036.84-1.875 1.875-1.875h17.25c1.035 0 1.875.84 1.875 1.875v12.75c0 1.035-.84 1.875-1.875 1.875H3.375A1.875 1.875 0 011.5 18.375V5.625zM3 5.625v12.75a.375.375 0 00.375.375h17.25a.375.375 0 00.375-.375V5.625a.375.375 0 00-.375-.375H3.375a.375.375 0 00-.375.375zM9.75 8.625a.75.75 0 000 1.5h6a.75.75 0 000-1.5h-6zm-.75 3.75a.75.75 0 01.75-.75h6a.75.75 0 010 1.5h-6a.75.75 0 01-.75-.75zM9.75 15.375a.75.75 0 000 1.5h6a.75.75 0 000-1.5h-6z" clip-rule="evenodd" />
        </svg>
      </button>
    </div>

    <!-- New Folder Modal -->
    <div v-if="showNewFolder" class="modal-overlay" @click.self="showNewFolder = false">
      <div class="modal">
        <h3>New Folder</h3>
        <input v-model="newFolderName" @keyup.enter="confirmNewFolder" placeholder="Folder name" />
        <div class="modal-actions">
          <button class="btn" @click="showNewFolder = false">Cancel</button>
          <button class="btn btn-primary" @click="confirmNewFolder">Create</button>
        </div>
      </div>
    </div>

    <!-- New File Modal -->
    <div v-if="showNewFile" class="modal-overlay" @click.self="showNewFile = false">
      <div class="modal">
        <h3>New File</h3>
        <input v-model="newFileName" @keyup.enter="confirmNewFile" placeholder="File name" />
        <div class="modal-actions">
          <button class="btn" @click="showNewFile = false">Cancel</button>
          <button class="btn btn-primary" @click="confirmNewFile">Create</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--border);
  flex-wrap: wrap;
}
.toolbar-group {
  display: flex;
  align-items: center;
  gap: 6px;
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
.btn:hover:not(:disabled) {
  background: var(--accent-bg);
  border-color: var(--accent-border);
}
.btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.btn-primary {
  background: var(--accent);
  color: white;
  border-color: var(--accent);
}
.btn-primary:hover:not(:disabled) {
  opacity: 0.9;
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
</style>
