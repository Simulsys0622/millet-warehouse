<!-- 资料管理：品类 / 系列 / 角色字典 -->
<template>
  <div class="flex flex-col gap-4">
    <header class="flex shrink-0 flex-wrap items-end justify-between gap-3 px-0.5">
      <div>
        <h2 class="text-[26px] font-bold leading-tight text-g-900">资料管理</h2>
        <p class="mt-1 text-sm text-g-500">
          维护品类、系列和角色字典；新增或改名后会同步到库存页的表单和筛选项。
        </p>
      </div>
    </header>

    <div class="art-card p-4">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ElSegmented v-model="activeTab" :options="tabOptions" size="large" />
        <span class="text-xs text-g-500">字典改动会同步到库存页的表单和筛选</span>
      </div>
      <CategoryManager v-if="activeTab === 'categories'" />
      <SeriesManager v-else-if="activeTab === 'series'" />
      <CharacterManager v-else />
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ElMessage } from 'element-plus'
  import { useInventoryStore } from '@/store/modules/inventory'
  import CharacterManager from './modules/character-manager.vue'
  import CategoryManager from './modules/category-manager.vue'
  import SeriesManager from './modules/series-manager.vue'

  defineOptions({ name: 'MasterData' })

  const store = useInventoryStore()
  const activeTab = ref('categories')
  const tabOptions = computed(() => [
    { label: `品类 ${store.categories.length}`, value: 'categories' },
    { label: `系列 ${store.series.length}`, value: 'series' },
    { label: `角色 ${store.characters.length}`, value: 'characters' }
  ])

  onMounted(async () => {
    try {
      await Promise.all([store.fetchDictionaries(), store.fetchItems(), store.fetchCharacters()])
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '加载资料失败，请稍后重试')
    }
  })
</script>
