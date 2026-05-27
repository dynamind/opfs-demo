<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { initDb, execSql, getTables, getSchema, closeDb, type QueryResult, type DbInfo } from '../services/sqlite'

const dbInfo = ref<DbInfo | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const tables = ref<string[]>([])
const selectedTable = ref<string | null>(null)
const schema = ref<QueryResult[]>([])
const query = ref("SELECT name FROM sqlite_master WHERE type='table';")
const queryResults = ref<QueryResult[]>([])
const queryHistory = ref<string[]>([])
const activeTab = ref<'query' | 'browse'>('query')
const tableData = ref<QueryResult[]>([])

const isOpfs = computed(() => dbInfo.value?.mode === 'opfs')

async function runQuery() {
  if (!query.value.trim()) return
  loading.value = true
  error.value = null
  try {
    queryResults.value = await execSql(query.value)
    if (!queryHistory.value.includes(query.value)) {
      queryHistory.value.unshift(query.value)
      if (queryHistory.value.length > 10) queryHistory.value.pop()
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
    queryResults.value = []
  } finally {
    loading.value = false
  }
}

async function loadTables() {
  try {
    tables.value = await getTables()
  } catch (e) {
    console.error('Failed to load tables:', e)
  }
}

async function selectTable(name: string) {
  selectedTable.value = name
  activeTab.value = 'browse'
  loading.value = true
  error.value = null
  try {
    schema.value = await getSchema(name)
    tableData.value = await execSql(`SELECT * FROM ${JSON.stringify(name)} LIMIT 100`)
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
    schema.value = []
    tableData.value = []
  } finally {
    loading.value = false
  }
}

async function seedDatabase() {
  loading.value = true
  error.value = null
  try {
    await execSql(`
      CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        status TEXT DEFAULT 'active',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `)
    await execSql(`
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER,
        title TEXT NOT NULL,
        priority TEXT DEFAULT 'medium',
        completed INTEGER DEFAULT 0,
        FOREIGN KEY (project_id) REFERENCES projects(id)
      );
    `)
    // Insert sample data if empty
    const projects = await execSql("SELECT COUNT(*) as c FROM projects")
    if ((projects[0]?.rows[0][0] as number) === 0) {
      await execSql(`
        INSERT INTO projects (name, description, status) VALUES
        ('OPFS Explorer', 'A file manager demo for Origin Private File System', 'active'),
        ('SQLite WASM Demo', 'Demonstrating SQLite with OPFS persistence', 'active'),
        ('Browser Storage', 'Researching client-side storage options', 'completed');
      `)
      await execSql(`
        INSERT INTO tasks (project_id, title, priority, completed) VALUES
        (1, 'Design UI layout', 'high', 1),
        (1, 'Implement file operations', 'high', 1),
        (1, 'Add upload/download', 'medium', 1),
        (2, 'Integrate sqlite-wasm', 'high', 1),
        (2, 'Create query interface', 'medium', 1),
        (2, 'Show schema browser', 'low', 0),
        (3, 'Compare OPFS vs IndexedDB', 'medium', 1);
      `)
    }
    await loadTables()
    if (activeTab.value === 'browse' && selectedTable.value) {
      await selectTable(selectedTable.value)
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    dbInfo.value = await initDb()
    await loadTables()
    if (tables.value.length === 0) {
      await seedDatabase()
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    loading.value = false
  }
})

onUnmounted(() => {
  closeDb()
})
</script>

<template>
  <div class="sqlite-demo">
    <div class="sqlite-header">
      <div class="db-badge" :class="{ opfs: isOpfs }">
        <span class="indicator"></span>
        {{ isOpfs ? 'OPFS Persisted' : 'In-Memory' }}
      </div>
      <div class="sqlite-actions">
        <button class="btn" @click="seedDatabase" :disabled="loading">
          Seed Sample Data
        </button>
        <button class="btn" @click="loadTables" :disabled="loading">
          Refresh Tables
        </button>
      </div>
    </div>

    <div v-if="error" class="error-banner">
      <span>{{ error }}</span>
      <button @click="error = null">&times;</button>
    </div>

    <div class="sqlite-body">
      <aside class="tables-sidebar">
        <h4>Tables</h4>
        <div v-if="tables.length === 0" class="empty-tables">No tables</div>
        <button
          v-for="t in tables"
          :key="t"
          class="table-btn"
          :class="{ active: selectedTable === t }"
          @click="selectTable(t)"
        >
          {{ t }}
        </button>
      </aside>

      <main class="query-area">
        <div class="tabs">
          <button class="tab" :class="{ active: activeTab === 'query' }" @click="activeTab = 'query'">
            SQL Query
          </button>
          <button class="tab" :class="{ active: activeTab === 'browse' }" @click="activeTab = 'browse'">
            Table Browser
          </button>
        </div>

        <div v-if="activeTab === 'query'" class="tab-panel">
          <div class="query-input-area">
            <textarea
              v-model="query"
              class="query-input"
              placeholder="Enter SQL query..."
              rows="4"
              @keydown.ctrl.enter="runQuery"
            ></textarea>
            <div class="query-meta">
              <span class="hint">Ctrl+Enter to run</span>
              <button class="btn btn-primary" @click="runQuery" :disabled="loading">
                {{ loading ? 'Running...' : 'Run Query' }}
              </button>
            </div>
          </div>

          <div v-if="queryHistory.length > 0" class="history">
            <h4>History</h4>
            <div class="history-list">
              <button
                v-for="(q, i) in queryHistory"
                :key="i"
                class="history-item"
                @click="query = q"
                :title="q"
              >
                {{ q.length > 60 ? q.slice(0, 60) + '...' : q }}
              </button>
            </div>
          </div>

          <div v-if="queryResults.length > 0" class="results">
            <h4>Results</h4>
            <div v-for="(result, ri) in queryResults" :key="ri" class="result-set">
              <div class="result-meta">{{ result.rows.length }} row{{ result.rows.length === 1 ? '' : 's' }}</div>
              <div class="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th v-for="col in result.columns" :key="col">{{ col }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, rri) in result.rows" :key="rri">
                      <td v-for="(cell, ci) in row" :key="ci">
                        <span v-if="cell === null" class="null">NULL</span>
                        <span v-else>{{ cell }}</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="tab-panel">
          <div v-if="!selectedTable" class="empty-panel">
            Select a table from the sidebar to browse its data and schema.
          </div>
          <template v-else>
            <div v-if="schema.length > 0" class="schema-section">
              <h4>Schema: {{ selectedTable }}</h4>
              <div class="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th v-for="col in schema[0].columns" :key="col">{{ col }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, ri) in schema[0].rows" :key="ri">
                      <td v-for="(cell, ci) in row" :key="ci">
                        <span v-if="cell === null" class="null">NULL</span>
                        <span v-else>{{ cell }}</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div v-if="tableData.length > 0" class="data-section">
              <h4>Data: {{ selectedTable }}</h4>
              <div class="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th v-for="col in tableData[0].columns" :key="col">{{ col }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, ri) in tableData[0].rows" :key="ri">
                      <td v-for="(cell, ci) in row" :key="ci">
                        <span v-if="cell === null" class="null">NULL</span>
                        <span v-else>{{ cell }}</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </template>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.sqlite-demo {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}
.sqlite-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.db-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 500;
  background: var(--code-bg);
  color: var(--text);
}
.db-badge.opfs {
  background: rgba(16, 185, 129, 0.15);
  color: #10b981;
}
.indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
}
.sqlite-actions {
  display: flex;
  gap: 8px;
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
.sqlite-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}
.tables-sidebar {
  width: 180px;
  min-width: 180px;
  border-right: 1px solid var(--border);
  padding: 12px 8px;
  overflow-y: auto;
  background: rgba(0,0,0,0.02);
}
.tables-sidebar h4 {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--text);
  opacity: 0.7;
  letter-spacing: 0.5px;
}
.empty-tables {
  font-size: 12px;
  color: var(--text);
  opacity: 0.5;
  padding: 4px 8px;
}
.table-btn {
  display: block;
  width: 100%;
  text-align: left;
  padding: 5px 8px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: var(--text-h);
  font-size: 13px;
  cursor: pointer;
  transition: background 0.15s;
}
.table-btn:hover {
  background: var(--accent-bg);
}
.table-btn.active {
  background: var(--accent-bg);
  font-weight: 500;
}
.query-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.tabs {
  display: flex;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.tab {
  padding: 8px 16px;
  border: none;
  background: transparent;
  color: var(--text);
  font-size: 13px;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  transition: all 0.15s;
}
.tab:hover {
  color: var(--text-h);
}
.tab.active {
  color: var(--accent);
  border-bottom-color: var(--accent);
  font-weight: 500;
}
.tab-panel {
  flex: 1;
  overflow: auto;
  padding: 16px;
}
.query-input-area {
  margin-bottom: 16px;
}
.query-input {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text-h);
  font-family: var(--mono);
  font-size: 13px;
  line-height: 1.5;
  resize: vertical;
}
.query-input:focus {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.query-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}
.hint {
  font-size: 12px;
  color: var(--text);
  opacity: 0.6;
}
.history {
  margin-bottom: 16px;
}
.history h4 {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--text);
  opacity: 0.7;
  letter-spacing: 0.5px;
}
.history-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.history-item {
  text-align: left;
  padding: 5px 10px;
  border-radius: 4px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text-h);
  font-family: var(--mono);
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.history-item:hover {
  border-color: var(--accent-border);
  background: var(--accent-bg);
}
.results h4,
.schema-section h4,
.data-section h4 {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--text);
  opacity: 0.7;
  letter-spacing: 0.5px;
}
.result-set {
  margin-bottom: 16px;
}
.result-meta {
  font-size: 12px;
  color: var(--text);
  opacity: 0.7;
  margin-bottom: 4px;
}
.table-wrapper {
  overflow: auto;
  border: 1px solid var(--border);
  border-radius: 6px;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}
th, td {
  padding: 6px 10px;
  text-align: left;
  border-bottom: 1px solid var(--border);
}
th {
  background: var(--code-bg);
  font-weight: 600;
  color: var(--text-h);
  position: sticky;
  top: 0;
}
tr:last-child td {
  border-bottom: none;
}
td {
  color: var(--text-h);
}
.null {
  color: var(--text);
  opacity: 0.5;
  font-style: italic;
}
.empty-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--text);
  opacity: 0.6;
  font-size: 13px;
}
</style>
