<script setup lang="ts">
import { ref, watch } from 'vue'
import { getRootDirectory, listDirectory } from '../services/opfs'
import type { TreeNode } from './Sidebar.vue'

const props = defineProps<{
  node: TreeNode
  level?: number
}>()

const emit = defineEmits<{
  navigate: [path: string[]]
}>()

const children = ref<TreeNode[]>([])
const loading = ref(false)

async function loadChildren() {
  if (loading.value || children.value.length > 0) return
  loading.value = true
  try {
    let current = await getRootDirectory()
    for (const segment of props.node.path) {
      current = await current.getDirectoryHandle(segment)
    }
    const entries = await listDirectory(current)
    children.value = entries
      .filter(e => e.kind === 'directory')
      .map(e => ({
        name: e.name,
        path: [...props.node.path, e.name],
        expanded: false,
        children: [],
        loading: false,
      }))
  } catch {
    children.value = []
  } finally {
    loading.value = false
  }
}

watch(() => props.node.expanded, (expanded) => {
  if (expanded) {
    loadChildren()
  }
})

function toggle() {
  props.node.expanded = !props.node.expanded
}

function navigate() {
  emit('navigate', props.node.path)
}
</script>

<template>
  <div class="tree-node">
    <div class="tree-row" :style="{ paddingLeft: (level || 0) * 16 + 8 + 'px' }">
      <button class="toggle-btn" @click.stop="toggle">
        <svg
          v-if="!loading"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          width="12"
          height="12"
          :class="{ rotated: node.expanded }"
        >
          <path fill-rule="evenodd" d="M16.28 11.47a.75.75 0 010 1.06l-7.5 7.5a.75.75 0 01-1.06-1.06L14.69 12 7.72 5.03a.75.75 0 011.06-1.06l7.5 7.5z" clip-rule="evenodd" />
        </svg>
        <span v-else class="spinner"></span>
      </button>
      <button class="node-label" @click="navigate">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16" class="folder-icon">
          <path d="M19.5 21a3 3 0 003-3v-4.5a3 3 0 00-3-3h-15a3 3 0 00-3 3V18a3 3 0 003 3h15zM1.5 10.146V6a3 3 0 013-3h5.379a2.25 2.25 0 011.59.659l2.122 2.121c.14.141.331.22.53.22H19.5a3 3 0 013 3v1.146A4.483 4.483 0 0019.5 9h-15a4.483 4.483 0 00-3 1.146z" />
        </svg>
        <span>{{ node.name }}</span>
      </button>
    </div>
    <div v-if="node.expanded" class="tree-children">
      <TreeNode
        v-for="child in children"
        :key="child.name"
        :node="child"
        :level="(level || 0) + 1"
        @navigate="emit('navigate', $event)"
      />
    </div>
  </div>
</template>

<style scoped>
.tree-node {
  user-select: none;
}
.tree-row {
  display: flex;
  align-items: center;
  gap: 2px;
  height: 28px;
}
.toggle-btn {
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--text);
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
}
.toggle-btn svg {
  transition: transform 0.15s;
}
.toggle-btn svg.rotated {
  transform: rotate(90deg);
}
.spinner {
  width: 10px;
  height: 10px;
  border: 1.5px solid var(--border);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  display: inline-block;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
.node-label {
  display: flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: transparent;
  color: var(--text-h);
  font-size: 13px;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 4px;
  flex: 1;
  overflow: hidden;
}
.node-label:hover {
  background: var(--accent-bg);
}
.node-label span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.folder-icon {
  color: #f59e0b;
  flex-shrink: 0;
}
</style>
