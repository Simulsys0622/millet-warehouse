<template>
  <div class="art-refresh-meta">
    <span class="refresh-time" :title="fullTimeText">{{ updatedText }}</span>
    <ElTooltip content="刷新数据" placement="top">
      <ElButton
        class="refresh-btn"
        circle
        :icon="Refresh"
        :loading="loading"
        aria-label="刷新数据"
        @click="emit('refresh')"
      />
    </ElTooltip>
  </div>
</template>

<script setup lang="ts">
  import { Refresh } from '@element-plus/icons-vue'

  defineOptions({ name: 'ArtRefreshMeta' })

  const props = withDefaults(
    defineProps<{
      updatedAt: Date | null
      loading?: boolean
    }>(),
    { loading: false }
  )

  const emit = defineEmits<{
    (e: 'refresh'): void
  }>()

  const pad = (value: number) => String(value).padStart(2, '0')

  const fullTimeText = computed(() => {
    if (!props.updatedAt) return '尚未刷新'
    const d = props.updatedAt
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  })

  const updatedText = computed(() => {
    const d = props.updatedAt
    if (!d) return '尚未更新'
    const now = new Date()
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    const time = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    return sameDay
      ? `更新于 ${time}`
      : `更新于 ${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${time}`
  })
</script>

<style scoped>
  .art-refresh-meta {
    display: inline-flex;
    gap: 8px;
    align-items: center;
  }

  .refresh-time {
    font-size: 12px;
    color: var(--art-gray-400);
    white-space: nowrap;
  }

  .art-refresh-meta .refresh-btn.el-button {
    flex: none;
    width: 36px;
    margin-left: 0;
  }
</style>
