/**
 * OPFS Service - Wraps the Origin Private File System API
 */

export interface FileSystemEntry {
  name: string
  kind: 'file' | 'directory'
  size?: number
  lastModified?: number
  handle: FileSystemFileHandle | FileSystemDirectoryHandle
}

export interface DirectoryContext {
  path: string
  handle: FileSystemDirectoryHandle
}

let rootDir: FileSystemDirectoryHandle | null = null

export async function getRootDirectory(): Promise<FileSystemDirectoryHandle> {
  if (!rootDir) {
    rootDir = await navigator.storage.getDirectory()
  }
  return rootDir
}

export async function listDirectory(
  dirHandle: FileSystemDirectoryHandle
): Promise<FileSystemEntry[]> {
  const entries: FileSystemEntry[] = []
  for await (const [name, handle] of dirHandle.entries()) {
    if (handle.kind === 'file') {
      const file = await (handle as FileSystemFileHandle).getFile()
      entries.push({
        name,
        kind: 'file',
        size: file.size,
        lastModified: file.lastModified,
        handle: handle as FileSystemFileHandle,
      })
    } else {
      entries.push({
        name,
        kind: 'directory',
        handle: handle as FileSystemDirectoryHandle,
      })
    }
  }
  // Sort: directories first, then alphabetically
  entries.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'directory' ? -1 : 1
    return a.name.localeCompare(b.name)
  })
  return entries
}

export async function createDirectory(
  parentHandle: FileSystemDirectoryHandle,
  name: string
): Promise<FileSystemDirectoryHandle> {
  return parentHandle.getDirectoryHandle(name, { create: true })
}

export async function createFile(
  parentHandle: FileSystemDirectoryHandle,
  name: string,
  data: Blob | string
): Promise<FileSystemFileHandle> {
  const fileHandle = await parentHandle.getFileHandle(name, { create: true })
  const writable = await fileHandle.createWritable()
  if (typeof data === 'string') {
    await writable.write(data)
  } else {
    // Convert Blob/File to ArrayBuffer for reliable writes across browsers
    const buffer = await data.arrayBuffer()
    await writable.write(buffer)
  }
  await writable.close()
  return fileHandle
}

export async function deleteEntry(
  parentHandle: FileSystemDirectoryHandle,
  name: string,
  recursive = false
): Promise<void> {
  await parentHandle.removeEntry(name, { recursive })
}

export async function renameEntry(
  parentHandle: FileSystemDirectoryHandle,
  oldName: string,
  newName: string
): Promise<FileSystemFileHandle | FileSystemDirectoryHandle> {
  // OPFS doesn't have a native rename, so we copy and delete
  const entry = await parentHandle.getFileHandle(oldName).catch(() =>
    parentHandle.getDirectoryHandle(oldName)
  )

  if (entry.kind === 'file') {
    const file = await (entry as FileSystemFileHandle).getFile()
    const newHandle = await parentHandle.getFileHandle(newName, { create: true })
    const writable = await newHandle.createWritable()
    await writable.write(file)
    await writable.close()
    await parentHandle.removeEntry(oldName)
    return newHandle
  } else {
    const newDir = await parentHandle.getDirectoryHandle(newName, { create: true })
    await copyDirectory(entry as FileSystemDirectoryHandle, newDir)
    await parentHandle.removeEntry(oldName, { recursive: true })
    return newDir
  }
}

async function copyDirectory(
  source: FileSystemDirectoryHandle,
  dest: FileSystemDirectoryHandle
): Promise<void> {
  for await (const [name, handle] of source.entries()) {
    if (handle.kind === 'file') {
      const file = await (handle as FileSystemFileHandle).getFile()
      const newFile = await dest.getFileHandle(name, { create: true })
      const writable = await newFile.createWritable()
      await writable.write(file)
      await writable.close()
    } else {
      const newDir = await dest.getDirectoryHandle(name, { create: true })
      await copyDirectory(handle as FileSystemDirectoryHandle, newDir)
    }
  }
}

export async function readFileAsText(handle: FileSystemFileHandle): Promise<string> {
  const file = await handle.getFile()
  return file.text()
}

export async function readFileAsBlob(handle: FileSystemFileHandle): Promise<Blob> {
  const file = await handle.getFile()
  return new Blob([await file.arrayBuffer()], { type: file.type || 'application/octet-stream' })
}

export async function resolvePath(
  pathSegments: string[]
): Promise<FileSystemDirectoryHandle> {
  let current = await getRootDirectory()
  for (const segment of pathSegments) {
    if (!segment) continue
    current = await current.getDirectoryHandle(segment)
  }
  return current
}

export async function uploadToOPFS(
  parentHandle: FileSystemDirectoryHandle,
  file: globalThis.File
): Promise<FileSystemFileHandle> {
  return createFile(parentHandle, file.name, file)
}

export async function downloadFromOPFS(handle: FileSystemFileHandle): Promise<void> {
  const file = await handle.getFile()
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export async function getFilePreview(entry: FileSystemEntry): Promise<string | null> {
  if (entry.kind !== 'file') return null
  try {
    const text = await readFileAsText(entry.handle as FileSystemFileHandle)
    return text.length > 2000 ? text.slice(0, 2000) + '...' : text
  } catch {
    return null
  }
}
