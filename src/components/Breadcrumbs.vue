<script setup lang="ts">
const props = defineProps<{
  path: string[]
}>()

const emit = defineEmits<{
  navigate: [index: number]
}>()
</script>

<template>
  <nav class="breadcrumbs">
    <button class="crumb root" @click="emit('navigate', -1)">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
        <path d="M19.006 3.705a.75.75 0 00-.512-1.41L6 6.838V3a.75.75 0 00-.75-.75h-1.5A.75.75 0 003 3v4.93l-1.006.365a.75.75 0 00.512 1.41l16.5-6z" />
        <path fill-rule="evenodd" d="M3.019 11.115L18 5.667V9.09l4.006 1.456a.75.75 0 11-.512 1.41l-16.5-6a.75.75 0 01-.513-1.41zM18 11.191V19a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19V7.852l13.5 4.908V19a.75.75 0 001.5 0v-7.19z" clip-rule="evenodd" />
      </svg>
    </button>
    <span class="separator">/</span>
    <template v-for="(segment, index) in path" :key="index">
      <button class="crumb" @click="emit('navigate', index)">{{ segment }}</button>
      <span v-if="index < path.length - 1" class="separator">/</span>
    </template>
  </nav>
</template>

<style scoped>
.breadcrumbs {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 16px;
  font-size: 13px;
  border-bottom: 1px solid var(--border);
  overflow-x: auto;
}
.crumb {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: var(--text-h);
  cursor: pointer;
  font-size: 13px;
  white-space: nowrap;
  transition: background 0.15s;
}
.crumb:hover {
  background: var(--accent-bg);
}
.separator {
  color: var(--text);
  opacity: 0.5;
  user-select: none;
}
</style>
