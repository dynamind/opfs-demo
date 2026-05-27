<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getRootDirectory, listDirectory } from '../services/opfs'
import TreeNode from './TreeNode.vue'

export interface TreeNode {
  name: string
  path: string[]
  expanded: boolean
  children: TreeNode[]
  loading: boolean
}

const emit = defineEmits<{
  navigate: [path: string[]]
}>()

const tree = ref<TreeNode[]>([])
const loading = ref(false)

onMounted(async () => {
  loading.value = true
  try {
    const root = await getRootDirectory()
    const entries = await listDirectory(root)
    tree.value = entries
      .filter(e => e.kind === 'directory')
      .map(e => ({
        name: e.name,
        path: [e.name],
        expanded: false,
        children: [],
        loading: false,
      }))
  } catch {
    tree.value = []
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar-header">
      <span>Favorites</span>
    </div>
    <nav class="sidebar-nav">
      <button class="nav-item" @click="emit('navigate', [])">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
          <path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 101.061 1.06l8.69-8.69z" />
          <path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.43z" />
        </svg>
        <span>OPFS Root</span>
      </button>
    </nav>

    <div class="sidebar-header" style="margin-top: 16px;">
      <span>Folders</span>
    </div>
    <div v-if="loading" class="sidebar-loading">Loading...</div>
    <div v-else-if="tree.length === 0" class="sidebar-empty">No folders yet</div>
    <TreeNode
      v-for="node in tree"
      :key="node.name"
      :node="node"
      @navigate="emit('navigate', $event)"
    />
  </aside>
</template>

<style scoped>
.sidebar {
  width: 200px;
  min-width: 200px;
  border-right: 1px solid var(--border);
  padding: 12px 8px;
  overflow-y: auto;
  background: rgba(0,0,0,0.02);
}
.sidebar-header {
  padding: 4px 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--text);
  opacity: 0.7;
  letter-spacing: 0.5px;
}
.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.nav-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: var(--text-h);
  font-size: 13px;
  cursor: pointer;
  transition: background 0.15s;
  text-align: left;
}
.nav-item:hover {
  background: var(--accent-bg);
}
.sidebar-loading, .sidebar-empty {
  padding: 8px;
  font-size: 12px;
  color: var(--text);
  opacity: 0.6;
}
</style>
