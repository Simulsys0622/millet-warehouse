<!-- 资料管理：主题字典 -->
<template>
  <div class="flex flex-col">
    <div class="flex shrink-0 flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-base font-semibold text-g-800">主题字典</h3>
        <p class="mt-1 text-xs leading-5 text-g-500">
          主题用于记录官方企划、活动或联动（如 琉光彩影、深空映像、玄方万象）， 可以挂在同 IP
          的商品上。
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <ElButton v-if="hasAuth('master-data:edit')" :icon="Sort" @click="openReorder"
          >调整顺序</ElButton
        >
        <ElButton v-if="hasAuth('master-data:add')" type="primary" :icon="Plus" @click="openCreate"
          >新增主题</ElButton
        >
      </div>
    </div>

    <div class="theme-tools">
      <ElInput
        v-model="keyword"
        class="theme-search"
        clearable
        placeholder="搜索主题名称"
        :prefix-icon="Search"
      />
      <ElSelect v-model="ipFilter" class="theme-ip-filter" clearable placeholder="全部 IP">
        <ElOption v-for="ip in store.ips" :key="ip.id" :label="ip.name" :value="ip.id" />
      </ElSelect>
      <span class="theme-tool-count">共 {{ filteredThemes.length }} 个主题</span>
    </div>

    <div class="mt-3">
      <div class="theme-table-wrap">
        <ArtTable
          :data="pagedThemes"
          row-key="id"
          class="w-full"
          :show-table-header="false"
          scrollbar-always-on
          :pagination-options="{ align: 'right' }"
          :border="false"
          :stripe="false"
          :pagination="{ current: currentPage, size: pageSize, total: filteredThemes.length }"
          :empty-text="keyword.trim() || ipFilter != null ? '没有找到匹配的主题' : '暂无主题'"
          @pagination:current-change="currentPage = $event"
          @pagination:size-change="pageSize = $event"
        >
          <ElTableColumn prop="name" label="主题名称" min-width="180" />
          <ElTableColumn label="所属 IP">
            <template #default="{ row }">
              {{ ipName(row.ipId) }}
            </template>
          </ElTableColumn>
          <ElTableColumn label="商品款式数">
            <template #default="{ row }">
              {{ row.itemCount ?? 0 }}
            </template>
          </ElTableColumn>
          <ElTableColumn
            v-if="hasAuth('master-data:edit') || hasAuth('master-data:delete')"
            label="操作"
            width="140"
          >
            <template #default="{ row }">
              <ElButton
                v-if="hasAuth('master-data:edit')"
                type="primary"
                link
                @click="openEdit(row)"
                >编辑</ElButton
              >
              <ElButton v-if="hasAuth('master-data:delete')" type="danger" link @click="remove(row)"
                >删除</ElButton
              >
            </template>
          </ElTableColumn>
        </ArtTable>
      </div>

      <div class="mobile-theme-list">
        <article v-for="theme in pagedThemes" :key="theme.id" class="mobile-data-card">
          <div class="mobile-data-head">
            <span class="mobile-data-name">{{ theme.name }}</span>
            <span class="mobile-data-count">{{ theme.itemCount ?? 0 }} 款</span>
          </div>
          <div class="mobile-data-meta">
            <span>{{ ipName(theme.ipId) }}</span>
          </div>
          <div class="mobile-data-actions">
            <ElButton
              v-if="hasAuth('master-data:edit')"
              type="primary"
              link
              size="small"
              @click="openEdit(theme)"
              >编辑</ElButton
            >
            <ElButton
              v-if="hasAuth('master-data:delete')"
              type="danger"
              link
              size="small"
              @click="remove(theme)"
              >删除</ElButton
            >
          </div>
        </article>
        <div v-if="filteredThemes.length > pageSize" class="mobile-pagination">
          <ElPagination
            v-model:current-page="currentPage"
            :page-size="pageSize"
            :total="filteredThemes.length"
            :pager-count="5"
            layout="prev, pager, next"
            small
            background
          />
        </div>
      </div>
    </div>

    <ElDialog
      v-model="dialogVisible"
      :title="editingId == null ? '新增主题' : '编辑主题'"
      width="min(480px, 94vw)"
      destroy-on-close
      :close-on-click-modal="false"
    >
      <ElForm ref="formRef" :model="form" :rules="rules" label-position="top">
        <ElFormItem label="主题名称" prop="name">
          <ElInput v-model="form.name" maxlength="60" placeholder="例如：琉光彩影" />
        </ElFormItem>
        <ElFormItem label="所属 IP" prop="ipId">
          <ElSelect v-model="form.ipId" placeholder="选择所属 IP" style="width: 100%">
            <ElOption v-for="ip in store.ips" :key="ip.id" :label="ip.name" :value="ip.id" />
          </ElSelect>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="save">保存</ElButton>
      </template>
    </ElDialog>

    <ElDialog
      v-model="reorderVisible"
      title="调整主题顺序"
      width="min(460px, 94vw)"
      body-class="dialog-body-no-top"
      destroy-on-close
      append-to-body
      :close-on-click-modal="false"
    >
      <div class="reorder-list">
        <VueDraggable
          v-model="reorderList"
          :animation="160"
          handle=".drag-handle"
          ghost-class="reorder-ghost"
        >
          <div v-for="(item, index) in reorderList" :key="item.id" class="reorder-item">
            <span class="drag-handle" title="拖拽调整顺序">
              <ArtSvgIcon icon="ri:drag-move-2-fill" />
            </span>
            <span class="reorder-name" :title="item.name">{{ item.name }}</span>
            <ElButton
              v-if="index !== 0"
              link
              class="reorder-top"
              title="置顶"
              @click="moveToTop(index)"
            >
              <svg
                class="reorder-top-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M5 4h14" />
                <path d="M12 20V9" />
                <path d="M7.5 13.5 12 9l4.5 4.5" />
              </svg>
            </ElButton>
            <span v-else class="reorder-top-placeholder"></span>
          </div>
        </VueDraggable>
        <div v-if="reorderList.length === 0" class="reorder-empty">暂无主题</div>
      </div>
      <template #footer>
        <ElButton :disabled="savingReorder" @click="reorderVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="savingReorder" @click="saveReorder">确定</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { Plus, Search, Sort } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import { VueDraggable } from 'vue-draggable-plus'
  import {
    createInventoryTheme,
    deleteInventoryTheme,
    reorderInventoryThemes,
    updateInventoryTheme
  } from '@/api/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'
  import type { InventoryTheme, ThemeForm } from '@/types/inventory'

  defineOptions({ name: 'ThemeManager' })

  const store = useInventoryStore()
  const { hasAuth } = useAuth()
  const formRef = ref<FormInstance>()
  const dialogVisible = ref(false)
  const saving = ref(false)
  const editingId = ref<number | null>(null)
  const reorderVisible = ref(false)
  const savingReorder = ref(false)
  const reorderList = ref<InventoryTheme[]>([])
  const currentPage = ref(1)
  const pageSize = ref(10)
  const keyword = ref('')
  const ipFilter = ref<number | undefined>()
  const form = reactive<ThemeForm>({ ipId: null, name: '', sortOrder: 0 })

  const filteredThemes = computed(() => {
    const kw = keyword.value.trim().toLowerCase()
    return store.themes.filter((theme) => {
      if (ipFilter.value != null && theme.ipId !== ipFilter.value) return false
      if (!kw) return true
      return theme.name.toLowerCase().includes(kw)
    })
  })

  const pagedThemes = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value
    return filteredThemes.value.slice(start, start + pageSize.value)
  })
  watch([keyword, ipFilter], () => {
    currentPage.value = 1
  })
  watch(pageSize, () => {
    currentPage.value = 1
  })
  watch(
    () => filteredThemes.value.length,
    () => {
      const maxPage = Math.max(1, Math.ceil(filteredThemes.value.length / pageSize.value))
      if (currentPage.value > maxPage) currentPage.value = maxPage
    }
  )
  const rules: FormRules = {
    name: [{ required: true, message: '请输入主题名称', trigger: 'blur' }],
    ipId: [{ required: true, message: '请选择所属 IP', trigger: 'change' }]
  }
  const ipName = (ipId: number) => store.ips.find((ip) => ip.id === ipId)?.name ?? '-'
  const refreshData = async () => {
    await store.fetchDictionaries()
  }

  const openCreate = () => {
    editingId.value = null
    form.name = ''
    form.ipId = store.ips.find((ip) => ip.name === '鸣潮')?.id ?? store.ips[0]?.id ?? null
    form.sortOrder = Math.max(0, ...store.themes.map((item) => item.sortOrder)) + 1
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
  }

  const openEdit = (row: InventoryTheme) => {
    editingId.value = row.id
    form.name = row.name
    form.ipId = row.ipId
    form.sortOrder = row.sortOrder
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
  }

  const save = async () => {
    if (!formRef.value || saving.value) return
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return
    saving.value = true
    try {
      const payload: ThemeForm = {
        ipId: form.ipId,
        name: form.name.trim(),
        sortOrder: form.sortOrder
      }
      if (editingId.value == null) {
        await createInventoryTheme(payload)
        ElMessage.success('主题已新增')
      } else {
        await updateInventoryTheme(editingId.value, payload)
        ElMessage.success('主题已保存')
      }
      await refreshData()
      dialogVisible.value = false
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '保存失败，请稍后重试')
    } finally {
      saving.value = false
    }
  }

  const openReorder = () => {
    reorderList.value = store.themes.map((item) => ({ ...item }))
    reorderVisible.value = true
  }

  const moveToTop = (index: number) => {
    if (index <= 0) return
    const next = [...reorderList.value]
    const [item] = next.splice(index, 1)
    next.unshift(item)
    reorderList.value = next
  }

  const saveReorder = async () => {
    if (savingReorder.value) return
    const ids = reorderList.value.map((item) => item.id)
    const currentIds = store.themes.map((item) => item.id)
    if (ids.length === currentIds.length && ids.every((id, index) => id === currentIds[index])) {
      reorderVisible.value = false
      return
    }
    savingReorder.value = true
    try {
      await reorderInventoryThemes(ids)
      await refreshData()
      reorderVisible.value = false
      ElMessage.success('主题排序已保存')
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '排序保存失败，请稍后重试')
      await refreshData()
    } finally {
      savingReorder.value = false
    }
  }

  const remove = (row: InventoryTheme) => {
    ElMessageBox.confirm(`确定删除主题「${row.name}」吗？`, '删除主题', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
      .then(async () => {
        try {
          await deleteInventoryTheme(row.id)
          await refreshData()
          ElMessage.success(`主题「${row.name}」已删除`)
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '删除失败，请稍后重试')
        }
      })
      .catch(() => {})
  }
</script>

<style scoped>
  .theme-tools {
    position: sticky;
    top: var(--master-tools-sticky-top, 112px);
    z-index: 34;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    padding: 8px 0;
    margin-top: 0;
    background: var(--default-box-color);
  }

  .theme-search {
    width: 240px;
  }

  .theme-ip-filter {
    width: 160px;
  }

  .theme-tool-count {
    margin-left: auto;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .reorder-list {
    max-height: 460px;
    padding: 0 4px;
    overflow-y: auto;
  }

  .reorder-item {
    display: flex;
    gap: 10px;
    align-items: center;
    height: 40px;
    padding: 0 10px;
    font-size: 14px;
    color: var(--art-gray-700);
    border-radius: 6px;
    transition: background-color 0.15s;
  }

  .reorder-item:hover {
    background: var(--el-color-primary-light-9);
  }

  .reorder-ghost {
    opacity: 0.35;
  }

  .drag-handle {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 28px;
    color: var(--art-gray-400);
    cursor: grab;
  }

  .drag-handle:hover {
    color: var(--el-color-primary);
  }

  .drag-handle:active {
    cursor: grabbing;
  }

  .reorder-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-weight: 500;
    color: var(--art-gray-800);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .reorder-top {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    padding: 0;
    color: var(--art-gray-500);
  }

  .reorder-top:hover {
    color: var(--el-color-primary);
  }

  .reorder-top-icon {
    width: 16px;
    height: 16px;
  }

  .reorder-top-placeholder {
    flex: none;
    width: 26px;
  }

  .reorder-empty {
    padding: 24px 0;
    font-size: 13px;
    color: var(--art-gray-400);
    text-align: center;
  }

  .mobile-theme-list {
    display: none;
  }

  @media (width <= 800px) {
    .theme-tools {
      align-items: stretch;
    }

    .theme-search {
      flex: 1 1 100%;
      width: 100%;
    }

    .theme-ip-filter {
      flex: 1 1 100%;
      width: 100%;
    }

    .theme-tool-count {
      margin-left: 0;
    }

    .theme-table-wrap {
      display: none;
    }

    .mobile-theme-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mobile-data-card {
      padding: 12px;
      background: var(--default-box-color);
      border: 1px solid var(--art-gray-200);
      border-radius: 12px;
    }

    .mobile-data-head {
      display: flex;
      gap: 8px;
      align-items: center;
      justify-content: space-between;
    }

    .mobile-data-name {
      min-width: 0;
      overflow: hidden;
      font-size: 14px;
      font-weight: 600;
      color: var(--art-gray-900);
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .mobile-data-count {
      flex: none;
      font-size: 12px;
      font-weight: 500;
      color: var(--art-gray-600);
    }

    .mobile-data-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 6px;
      font-size: 12px;
      color: var(--art-gray-500);
    }

    .mobile-data-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
      padding-top: 8px;
      margin-top: 8px;
      border-top: 1px solid var(--art-gray-100);
    }

    .mobile-data-actions .el-button {
      margin-left: 0;
    }

    .mobile-pagination {
      display: flex;
      justify-content: center;
      padding-top: 4px;
    }

    .mobile-pagination :deep(.el-pagination) {
      flex-wrap: wrap;
      row-gap: 6px;
      justify-content: center;
    }
  }
</style>
