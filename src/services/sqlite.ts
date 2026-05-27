/**
 * SQLite Service - Communicates with the SQLite Web Worker
 *
 * OPFS-backed SQLite requires running in a Web Worker with
 * Cross-Origin-Opener-Policy: same-origin
 * Cross-Origin-Embedder-Policy: require-corp
 */

export interface QueryResult {
  columns: string[]
  rows: unknown[][]
}

export interface DbInfo {
  mode: 'opfs' | 'memory'
  filename: string
}

let worker: Worker | null = null
let msgId = 0
const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>()

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('../workers/sqlite.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent) => {
      const { id, success, result, error } = e.data
      const p = pending.get(id)
      if (p) {
        pending.delete(id)
        if (success) {
          p.resolve(result)
        } else {
          p.reject(new Error(error || 'Worker error'))
        }
      }
    }
    worker.onerror = (err) => {
      console.error('Worker error:', err)
    }
  }
  return worker
}

function send(action: string, sql?: string, params?: unknown[]): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const id = ++msgId
    pending.set(id, { resolve, reject })
    getWorker().postMessage({ id, action, sql, params })
  })
}

export async function initDb(): Promise<DbInfo> {
  return send('init') as Promise<DbInfo>
}

export async function execSql(sql: string, params?: unknown[]): Promise<QueryResult[]> {
  return send('exec', sql, params) as Promise<QueryResult[]>
}

export async function getTables(): Promise<string[]> {
  return send('tables') as Promise<string[]>
}

export async function getSchema(table: string): Promise<QueryResult[]> {
  return send('schema', table) as Promise<QueryResult[]>
}

export function closeDb(): void {
  if (worker) {
    send('close')
    worker.terminate()
    worker = null
  }
}
