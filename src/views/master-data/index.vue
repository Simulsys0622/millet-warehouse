<!-- 资料管理：品类 / 主题 / 角色字典 -->
<template>
  <div class="flex flex-col gap-4">
    <header class="flex shrink-0 flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-[22px] font-bold leading-tight text-g-900 sm:text-[26px]">资料管理</h2>
        <p class="mt-1 text-sm text-g-500">
          维护品类、主题和角色字典；新增或改名后会同步到库存页的表单和筛选项。
        </p>
      </div>
    </header>

    <div class="art-card master-card p-4 pt-1.5">
      <ElTabs v-model="activeTab">
        <ElTabPane label="品类" name="categories">
          <CategoryManager />
        </ElTabPane>
        <ElTabPane label="主题" name="themes">
          <ThemeManager />
        </ElTabPane>
        <ElTabPane label="角色" name="characters">
          <CharacterManager />
        </ElTabPane>
      </ElTabs>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ElMessage } from 'element-plus'
  import { useInventoryStore } from '@/store/modules/inventory'
  import CharacterManager from './modules/character-manager.vue'
  import CategoryManager from './modules/category-manager.vue'
  import ThemeManager from './modules/theme-manager.vue'

  defineOptions({ name: 'MasterData' })

  const store = useInventoryStore()
  const activeTab = ref('categories')

  onMounted(async () => {
    try {
      await store.fetchDictionaries()
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '加载资料失败，请稍后重试')
    }
  })
</script>

<style scoped>
  .master-card {
    --master-tools-sticky-top: 112px;
  }

  .master-card :deep(.el-tabs__header) {
    position: sticky;
    top: 60px;
    z-index: 35;
    box-sizing: border-box;
    height: 52px;
    padding: 8px 0 0;
    margin-bottom: 0 !important;
    background: var(--default-box-color);
  }

  .master-card :deep(.el-tabs__content) {
    padding-top: 12px;
    overflow: visible;
  }
</style>
