<!-- 资料管理：品类字典 -->
<template>
  <div class="flex flex-col">
    <div class="flex shrink-0 flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-base font-semibold text-g-800">品类字典</h3>
        <p class="mt-1 text-xs leading-5 text-g-500">
          新增品类后会立即出现在库存筛选和新增 /
          编辑弹窗中；正在被商品使用的品类不能删除，列表顺序可通过「调整顺序」修改。「商品款式数」按商品档案款式统计，不是库存件数。
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <ElButton v-if="hasAuth('master-data:edit')" :icon="Sort" @click="openReorder"
          >调整顺序</ElButton
        >
        <ElButton v-if="hasAuth('master-data:add')" type="primary" :icon="Plus" @click="openCreate"
          >新增品类</ElButton
        >
      </div>
    </div>

    <div class="mt-3">
      <ArtTable
        :data="pagedCategories"
        row-key="id"
        class="w-full"
        :loading="store.loading"
        :show-table-header="false"
        scrollbar-always-on
        :pagination-options="{ align: 'right' }"
        :border="false"
        :stripe="false"
        :pagination="{ current: currentPage, size: pageSize, total: store.categories.length }"
        empty-text="暂无品类"
        @pagination:current-change="currentPage = $event"
        @pagination:size-change="pageSize = $event"
      >
        <ElTableColumn prop="name" label="品类名称" min-width="200" />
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
            <ElButton v-if="hasAuth('master-data:edit')" type="primary" link @click="openEdit(row)"
              >编辑</ElButton
            >
            <ElButton v-if="hasAuth('master-data:delete')" type="danger" link @click="remove(row)"
              >删除</ElButton
            >
          </template>
        </ElTableColumn>
      </ArtTable>
    </div>

    <ElDialog
      v-model="dialogVisible"
      :title="editingId == null ? '新增品类' : '编辑品类'"
      width="min(440px, 94vw)"
      destroy-on-close
    >
      <ElForm ref="formRef" :model="form" :rules="rules" label-position="top">
        <ElFormItem label="品类名称" prop="name">
          <ElInput
            v-model="form.name"
            maxlength="30"
            placeholder="请输入品类名称"
            @keyup.enter="save"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="save">保存</ElButton>
      </template>
    </ElDialog>

    <ElDialog
      v-model="reorderVisible"
      title="调整品类顺序"
      width="min(460px, 94vw)"
      destroy-on-close
      append-to-body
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
            <span class="reorder-count">{{ item.itemCount ?? 0 }} 款</span>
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
        <div v-if="reorderList.length === 0" class="reorder-empty">暂无品类</div>
      </div>
      <template #footer>
        <ElButton :disabled="savingReorder" @click="reorderVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="savingReorder" @click="saveReorder">确定</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { Plus, Sort } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import { VueDraggable } from 'vue-draggable-plus'
  import {
    createInventoryCategory,
    deleteInventoryCategory,
    reorderInventoryCategories,
    updateInventoryCategory
  } from '@/api/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'
  import type { CategoryForm, InventoryCategory } from '@/types/inventory'

  defineOptions({ name: 'CategoryManager' })

  const store = useInventoryStore()
  const { hasAuth } = useAuth()
  const formRef = ref<FormInstance>()
  const dialogVisible = ref(false)
  const saving = ref(false)
  const editingId = ref<number | null>(null)
  const reorderVisible = ref(false)
  const savingReorder = ref(false)
  const reorderList = ref<InventoryCategory[]>([])
  const form = reactive<CategoryForm>({ name: '', sortOrder: 0 })
  const currentPage = ref(1)
  const pageSize = ref(10)
  const pagedCategories = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value
    return store.categories.slice(start, start + pageSize.value)
  })

  watch(pageSize, () => {
    currentPage.value = 1
  })

  watch(
    () => store.categories.length,
    () => {
      const maxPage = Math.max(1, Math.ceil(store.categories.length / pageSize.value))
      if (currentPage.value > maxPage) currentPage.value = maxPage
    }
  )

  const rules: FormRules = {
    name: [{ required: true, message: '请输入品类名称', trigger: 'blur' }]
  }

  const refreshData = async () => {
    await store.fetchDictionaries()
  }

  const openCreate = () => {
    editingId.value = null
    form.name = ''
    form.sortOrder = Math.max(0, ...store.categories.map((item) => item.sortOrder)) + 1
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
  }

  const openEdit = (row: InventoryCategory) => {
    editingId.value = row.id
    form.name = row.name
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
      const payload: CategoryForm = { name: form.name.trim(), sortOrder: form.sortOrder }
      if (editingId.value == null) {
        const created = await createInventoryCategory(payload)
        // 新增品类默认排在最后，保持排序值连续
        const nextIds = [...store.categories.map((item) => item.id), created.id]
        await reorderInventoryCategories(nextIds).catch(() => undefined)
        ElMessage.success('品类已新增')
      } else {
        await updateInventoryCategory(editingId.value, payload)
        ElMessage.success('品类已保存')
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
    reorderList.value = store.categories.map((item) => ({ ...item }))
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
    const currentIds = store.categories.map((item) => item.id)
    if (ids.length === currentIds.length && ids.every((id, index) => id === currentIds[index])) {
      reorderVisible.value = false
      return
    }
    savingReorder.value = true
    try {
      await reorderInventoryCategories(ids)
      await refreshData()
      reorderVisible.value = false
      ElMessage.success('品类排序已保存')
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '排序保存失败，请稍后重试')
      await refreshData()
    } finally {
      savingReorder.value = false
    }
  }

  const remove = (row: InventoryCategory) => {
    ElMessageBox.confirm(`确定删除品类「${row.name}」吗？`, '删除品类', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
      .then(async () => {
        try {
          await deleteInventoryCategory(row.id)
          await refreshData()
          ElMessage.success(`品类「${row.name}」已删除`)
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '删除失败，请稍后重试')
        }
      })
      .catch(() => {})
  }
</script>

<style scoped>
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

  .reorder-count {
    flex: none;
    font-size: 12px;
    color: var(--art-gray-400);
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
</style>
