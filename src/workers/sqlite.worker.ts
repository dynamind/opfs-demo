import sqlite3InitModule from '@sqlite.org/sqlite-wasm'

type QueryResult = {
  columns: string[]
  rows: unknown[][]
}

let db: any = null
let sqlite3: any = null

interface WorkerRequest {
  id: number
  action: 'init' | 'exec' | 'close' | 'tables' | 'schema'
  sql?: string
  params?: unknown[]
}

interface WorkerResponse {
  id: number
  success: boolean
  result?: unknown
  error?: string
}

function post(id: number, success: boolean, result?: unknown, error?: string) {
  self.postMessage({ id, success, result, error } as WorkerResponse)
}

async function init() {
  sqlite3 = await (sqlite3InitModule as any)({
    print: () => {},
    printErr: () => {},
  })

  // Detect OPFS support via the actual API we use. Note: older guards like
  // `'opfs' in sqlite3` are unreliable — in current @sqlite.org/sqlite-wasm
  // builds the OPFS VFS registers and `sqlite3.oo1.OpfsDb` works even though
  // the `sqlite3.opfs` convenience namespace is not attached as a property.
  const opfsAvailable = typeof sqlite3.oo1?.OpfsDb === 'function'

  if (opfsAvailable) {
    db = new sqlite3.oo1.OpfsDb('/opfs-demo.sqlite3')
    return { mode: 'opfs', filename: db.filename }
  } else {
    db = new sqlite3.oo1.DB('/demo.sqlite3', 'ct')
    return { mode: 'memory', filename: db.filename }
  }
}

function exec(sql: string, params: unknown[] = []): QueryResult[] {
  // sqlite-wasm populates `columnNames` and `resultRows` in place. Note we do
  // NOT use the exec callback's second arg for columns: the library invokes the
  // callback as `callback(row, stmt)`, so that arg is the Stmt, not the columns.
  const columns: string[] = []
  const rows: unknown[][] = []
  db.exec({
    sql,
    bind: params,
    rowMode: 'array',
    columnNames: columns,
    resultRows: rows,
  })
  if (columns.length === 0 && rows.length === 0) return []
  return [{ columns: [...columns], rows }]
}

function getTables(): string[] {
  const res = exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
  return res[0]?.rows.map(r => r[0] as string) || []
}

function getSchema(table: string): QueryResult[] {
  return exec(`PRAGMA table_info(${JSON.stringify(table)})`)
}

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const { id, action, sql, params } = e.data

  try {
    switch (action) {
      case 'init': {
        const info = await init()
        post(id, true, info)
        break
      }
      case 'exec': {
        if (!db) throw new Error('Database not initialized')
        const results = exec(sql || '', params)
        post(id, true, results)
        break
      }
      case 'tables': {
        if (!db) throw new Error('Database not initialized')
        post(id, true, getTables())
        break
      }
      case 'schema': {
        if (!db) throw new Error('Database not initialized')
        post(id, true, getSchema(sql || ''))
        break
      }
      case 'close': {
        if (db) {
          db.close()
          db = null
        }
        post(id, true, null)
        break
      }
      default:
        post(id, false, undefined, `Unknown action: ${action}`)
    }
  } catch (err) {
    post(id, false, undefined, err instanceof Error ? err.message : String(err))
  }
}
