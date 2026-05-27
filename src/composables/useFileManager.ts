import { ref, computed } from 'vue'
import {
  listDirectory,
  createDirectory,
  createFile,
  deleteEntry,
  renameEntry,
  uploadToOPFS,
  downloadFromOPFS,
  resolvePath,
  getFilePreview,
  type FileSystemEntry,
} from '../services/opfs'

export function useFileManager() {
  const path = ref<string[]>([])
  const entries = ref<FileSystemEntry[]>([])
  const selectedEntry = ref<FileSystemEntry | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const viewMode = ref<'grid' | 'list'>('grid')

  const currentPath = computed(() => path.value)
  const pathString = computed(() => '/' + path.value.join('/'))
  const isRoot = computed(() => path.value.length === 0)

  async function refresh() {
    loading.value = true
    error.value = null
    try {
      const dirHandle = await resolvePath(path.value)
      entries.value = await listDirectory(dirHandle)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to read directory'
      entries.value = []
    } finally {
      loading.value = false
    }
  }

  async function navigateTo(newPath: string[]) {
    path.value = newPath
    selectedEntry.value = null
    await refresh()
  }

  async function navigateInto(entry: FileSystemEntry) {
    if (entry.kind === 'directory') {
      path.value = [...path.value, entry.name]
      selectedEntry.value = null
      await refresh()
    }
  }

  async function navigateUp() {
    if (path.value.length > 0) {
      path.value = path.value.slice(0, -1)
      selectedEntry.value = null
      await refresh()
    }
  }

  async function navigateToIndex(index: number) {
    path.value = path.value.slice(0, index + 1)
    selectedEntry.value = null
    await refresh()
  }

  async function addFolder(name: string) {
    try {
      const dirHandle = await resolvePath(path.value)
      await createDirectory(dirHandle, name)
      await refresh()
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to create folder'
    }
  }

  async function addTextFile(name: string, content = '') {
    try {
      const dirHandle = await resolvePath(path.value)
      await createFile(dirHandle, name, content)
      await refresh()
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to create file'
    }
  }

  async function removeEntry(name: string, kind: 'file' | 'directory') {
    try {
      const dirHandle = await resolvePath(path.value)
      await deleteEntry(dirHandle, name, kind === 'directory')
      if (selectedEntry.value?.name === name) {
        selectedEntry.value = null
      }
      await refresh()
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to delete'
    }
  }

  async function rename(oldName: string, newName: string) {
    try {
      const dirHandle = await resolvePath(path.value)
      await renameEntry(dirHandle, oldName, newName)
      await refresh()
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to rename'
    }
  }

  async function uploadFiles(files: File[] | null) {
    if (!files || files.length === 0) return
    try {
      const dirHandle = await resolvePath(path.value)
      for (const file of files) {
        await uploadToOPFS(dirHandle, file)
      }
      await refresh()
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to upload'
    }
  }

  async function downloadFile(entry: FileSystemEntry) {
    if (entry.kind === 'file') {
      await downloadFromOPFS(entry.handle as FileSystemFileHandle)
    }
  }

  // Initialize
  refresh()

  return {
    path,
    currentPath,
    pathString,
    entries,
    selectedEntry,
    loading,
    error,
    viewMode,
    isRoot,
    refresh,
    navigateTo,
    navigateInto,
    navigateUp,
    navigateToIndex,
    addFolder,
    addTextFile,
    removeEntry,
    rename,
    uploadFiles,
    downloadFile,
    getFilePreview,
  }
}
