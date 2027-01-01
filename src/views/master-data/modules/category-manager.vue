<!-- 资料管理：品类字典（两级：一级分组 → 二级品类） -->
<template>
  <div class="flex flex-col">
    <div class="flex shrink-0 flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-base font-semibold text-g-800">品类字典</h3>
        <p class="mt-1 text-xs leading-5 text-g-500">
          品类支持两级：一级分组（如 亚克力 / 纸品）和二级品类（如 亚克力立牌 /
          色纸），没有子品类的直接作为一级品类（如 徽章）。 新增或改名后会立即同步到库存筛选和新增 /
          编辑弹窗；正在被商品使用的品类不能删除。
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <ElButton v-if="hasAuth('master-data:edit')" :icon="Sort" @click="openReorder">
          调整顺序
        </ElButton>
        <ElButton
          v-if="hasAuth('master-data:add')"
          type="primary"
          :icon="Plus"
          @click="openCreate()"
        >
          新增品类
        </ElButton>
      </div>
    </div>

    <div class="mt-3">
      <ElTable
        ref="tableRef"
        v-loading="store.loading"
        :data="categoryTree"
        row-key="id"
        :tree-props="{ children: 'children' }"
        :row-class-name="tableRowClassName"
        default-expand-all
        class="category-table w-full"
        empty-text="暂无品类"
        @row-click="handleRowClick"
      >
        <ElTableColumn label="品类名称" min-width="260">
          <template #default="{ row }">
            <span class="cat-cell" :class="{ 'is-group': row.childCount > 0 }">
              <span class="cat-name">{{ row.name }}</span>
              <span v-if="row.childCount > 0" class="cat-group-tag">一级分组</span>
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn label="商品款式数" min-width="190">
          <template #default="{ row }">
            <span class="cat-count">{{ row.totalCount }}</span>
            <span v-if="row.childCount > 0" class="cat-count-note">
              含 {{ row.childCount }} 个二级品类
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn
          v-if="
            hasAuth('master-data:add') ||
            hasAuth('master-data:edit') ||
            hasAuth('master-data:delete')
          "
          label="操作"
          width="210"
          align="right"
        >
          <template #default="{ row }">
            <ElButton
              v-if="hasAuth('master-data:add') && row.childCount > 0"
              type="primary"
              link
              @click.stop="openCreate(row)"
            >
              添加子品类
            </ElButton>
            <ElButton
              v-if="hasAuth('master-data:edit')"
              type="primary"
              link
              @click.stop="openEdit(row)"
            >
              编辑
            </ElButton>
            <ElButton
              v-if="hasAuth('master-data:delete')"
              type="danger"
              link
              @click.stop="remove(row)"
            >
              删除
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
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
        <ElFormItem label="上级分组（选填）">
          <ElSelect
            v-model="form.parentId"
            clearable
            filterable
            placeholder="不选则作为一级分组"
            style="width: 100%"
          >
            <ElOption
              v-for="item in parentOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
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
      title="调整品类顺序"
      width="min(640px, 94vw)"
      class="category-reorder-dialog"
      body-class="dialog-body-no-top"
      destroy-on-close
      append-to-body
    >
      <div class="reorder-tip">
        <span class="reorder-tip-dot"></span>
        拖动左侧手柄调整顺序：一级分组可在顶层拖动，二级品类可拖到其他分组或拖出分组
      </div>
      <div class="reorder-tree-wrap">
        <ElTree
          :data="reorderTreeData"
          node-key="id"
          :props="{ children: 'children', label: 'name' }"
          default-expand-all
          :expand-on-click-node="false"
          draggable
          :allow-drag="allowDrag"
          :allow-drop="allowDrop"
          class="reorder-tree"
          @node-drop="handleNodeDrop"
        >
          <template #default="{ node }">
            <div class="reorder-tree-row" :class="{ 'is-root': node.level === 1 }">
              <span class="drag-handle" title="拖拽调整顺序">
                <ArtSvgIcon icon="ri:drag-move-2-fill" />
              </span>
              <span class="reorder-tree-name">{{ node.data.name }}</span>
              <span v-if="(node.data.children?.length ?? 0) > 0" class="reorder-group-tag">
                一级分组
              </span>
              <span class="reorder-tree-count">
                <template v-if="(node.data.children?.length ?? 0) > 0">
                  {{ getTreeNodeTotal(node.data) }} 款 · {{ node.data.children.length }} 个二级品类
                </template>
                <template v-else>{{ node.data.itemCount ?? 0 }} 款</template>
              </span>
            </div>
          </template>
        </ElTree>
      </div>
      <template #footer>
        <ElButton :disabled="savingReorder" @click="reorderVisible = false">取消</ElButton>
        <ElButton
          type="primary"
          :loading="savingReorder"
          :disabled="!reorderChanged"
          @click="saveReorder"
        >
          保存顺序
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { Plus, Sort } from '@element-plus/icons-vue'
  import {
    ElMessage,
    ElMessageBox,
    type FormInstance,
    type FormRules,
    type TableInstance
  } from 'element-plus'
  import {
    createInventoryCategory,
    deleteInventoryCategory,
    reorderInventoryCategories,
    reorderInventoryCategoryTree,
    updateInventoryCategory
  } from '@/api/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'
  import type { CategoryForm, InventoryCategory } from '@/types/inventory'

  defineOptions({ name: 'CategoryManager' })

  interface CategoryTreeNode extends InventoryCategory {
    children?: CategoryTreeNode[]
    childCount: number
    totalCount: number
  }

  interface ReorderTreeNode extends InventoryCategory {
    children?: ReorderTreeNode[]
  }

  const store = useInventoryStore()
  const { hasAuth } = useAuth()
  const formRef = ref<FormInstance>()
  const tableRef = ref<TableInstance>()

  const dialogVisible = ref(false)
  const saving = ref(false)
  const editingId = ref<number | null>(null)
  const form = reactive<CategoryForm>({ name: '', parentId: null, sortOrder: 0 })

  const parentOptions = computed(() =>
    store.categories.filter(
      (item) => item.parentId == null && (editingId.value == null || item.id !== editingId.value)
    )
  )

  const categoryTree = computed<CategoryTreeNode[]>(() => {
    const parents = store.categories.filter((item) => item.parentId == null)
    return parents.map((parent) => {
      const children = store.categories
        .filter((item) => item.parentId === parent.id)
        .map<CategoryTreeNode>((child) => ({
          ...child,
          childCount: 0,
          totalCount: child.itemCount ?? 0
        }))
      if (children.length > 0) {
        return {
          ...parent,
          children,
          childCount: children.length,
          totalCount:
            (parent.itemCount ?? 0) + children.reduce((sum, item) => sum + item.totalCount, 0)
        }
      }
      return { ...parent, childCount: 0, totalCount: parent.itemCount ?? 0 }
    })
  })

  const tableRowClassName = ({ row }: { row: CategoryTreeNode }) =>
    row.children?.length ? 'category-row-expandable' : ''

  const handleRowClick = (row: CategoryTreeNode) => {
    if (!row.children?.length) return
    tableRef.value?.toggleRowExpansion(row)
  }

  const rules: FormRules = {
    name: [{ required: true, message: '请输入品类名称', trigger: 'blur' }]
  }

  const refreshData = async () => {
    await store.fetchDictionaries()
  }

  const openCreate = (parent?: InventoryCategory) => {
    editingId.value = null
    form.name = ''
    form.parentId = parent && parent.parentId == null ? parent.id : null
    form.sortOrder = Math.max(0, ...store.categories.map((item) => item.sortOrder)) + 1
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
  }

  const openEdit = (row: InventoryCategory) => {
    editingId.value = row.id
    form.name = row.name
    form.parentId = row.parentId ?? null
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
      const payload: CategoryForm = {
        name: form.name.trim(),
        parentId: form.parentId ?? null,
        sortOrder: form.sortOrder
      }
      if (editingId.value == null) {
        const created = await createInventoryCategory(payload)
        const ids = flattenCurrentTreeIds()
        ids.push(created.id)
        await reorderInventoryCategories(ids).catch(() => undefined)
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

  /** 按当前树结构拍平出完整品类 id 顺序（父级后紧跟自己的子级） */
  const flattenCurrentTreeIds = () => {
    const ids: number[] = []
    for (const node of categoryTree.value) {
      ids.push(node.id)
      if (node.children?.length) ids.push(...node.children.map((child) => child.id))
    }
    return ids
  }

  /* -------------------------------- 调整顺序 -------------------------------- */

  const reorderVisible = ref(false)
  const savingReorder = ref(false)
  const reorderTreeData = ref<ReorderTreeNode[]>([])
  const reorderInitialNodes = ref<Array<{ id: number; parentId: number | null }>>([])
  const reorderChangeTick = ref(0)

  const buildReorderTree = (): ReorderTreeNode[] => {
    const parents = store.categories.filter((item) => item.parentId == null)
    return parents.map((parent) => {
      const children = store.categories
        .filter((item) => item.parentId === parent.id)
        .map<ReorderTreeNode>((item) => ({ ...item }))
      return children.length > 0 ? { ...parent, children } : { ...parent }
    })
  }

  const flattenReorderTree = (tree: ReorderTreeNode[]) => {
    const nodes: Array<{ id: number; parentId: number | null }> = []
    for (const group of tree) {
      nodes.push({ id: group.id, parentId: null })
      for (const child of group.children ?? []) {
        nodes.push({ id: child.id, parentId: group.id })
      }
    }
    return nodes
  }

  const getTreeNodeTotal = (node: ReorderTreeNode) => {
    if (!node.children?.length) return node.itemCount ?? 0
    return (
      (node.itemCount ?? 0) + node.children.reduce((sum, child) => sum + (child.itemCount ?? 0), 0)
    )
  }

  const reorderChanged = computed(() => {
    const tick = reorderChangeTick.value
    return (
      tick >= 0 &&
      JSON.stringify(flattenReorderTree(reorderTreeData.value)) !==
        JSON.stringify(reorderInitialNodes.value)
    )
  })

  /** 一级分组只能在顶层前后移动；一级叶子可移入分组或顶层；二级品类可跨分组移动或移出到顶层 */
  const allowDrag = () => true
  const allowDrop = (draggingNode: any, dropNode: any, type: 'prev' | 'inner' | 'next') => {
    const dragHasChildren = (draggingNode.data.children?.length ?? 0) > 0
    if (draggingNode.level === 1) {
      // 已经是一级分组（带子级）的节点不能在顶层以外移动，避免出现三级
      if (dragHasChildren) return dropNode.level === 1 && type !== 'inner'
      // 一级叶子：可以拖进分组成为二级，也可以放回顶层
      if (dropNode.level === 1) return true
      return type !== 'inner'
    }
    // 二级品类
    if (dropNode.level === 1) return true
    return type !== 'inner'
  }
  const handleNodeDrop = () => {
    reorderChangeTick.value++
  }

  const openReorder = () => {
    reorderTreeData.value = buildReorderTree()
    reorderInitialNodes.value = flattenReorderTree(reorderTreeData.value)
    reorderChangeTick.value = 0
    reorderVisible.value = true
  }

  const saveReorder = async () => {
    if (savingReorder.value) return
    const nodes = flattenReorderTree(reorderTreeData.value)
    if (JSON.stringify(nodes) === JSON.stringify(reorderInitialNodes.value)) {
      reorderVisible.value = false
      return
    }
    savingReorder.value = true
    try {
      await reorderInventoryCategoryTree(nodes)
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

  const remove = (row: InventoryCategory & { childCount?: number }) => {
    const hasChildren = (row.childCount ?? 0) > 0
    const message = hasChildren
      ? `一级分组「${row.name}」下有 ${row.childCount} 个二级品类，删除分组后这些二级品类会保留并变成未分组，确定删除吗？`
      : `确定删除品类「${row.name}」吗？`
    ElMessageBox.confirm(message, '删除品类', {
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
  .category-table :deep(.el-table__expand-icon) {
    margin-right: 4px;
    vertical-align: middle;
  }

  .category-table :deep(.category-row-expandable) {
    cursor: pointer;
  }

  .cat-cell {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    vertical-align: middle;
  }

  .category-table :deep(.el-table__row--level-0) .cat-name {
    font-weight: 500;
    color: var(--art-gray-900);
  }

  .cat-name {
    font-weight: 400;
    color: var(--art-gray-700);
  }

  .cat-group-tag {
    flex: none;
    padding: 1px 7px;
    font-size: 11px;
    font-weight: 500;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-radius: 999px;
  }

  .cat-count {
    font-weight: 500;
    color: var(--art-gray-800);
  }

  .cat-count-note {
    margin-left: 6px;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .reorder-tip {
    display: flex;
    gap: 6px;
    align-items: center;
    margin-bottom: 10px;
    font-size: 12px;
    line-height: 18px;
    color: #909399;
  }

  .reorder-tip-dot {
    flex: none;
    width: 6px;
    height: 6px;
    background: var(--el-color-primary);
    border-radius: 50%;
  }

  .reorder-tree-wrap {
    max-height: 56vh;
    padding: 2px 6px 2px 0;
    overflow-y: auto;
  }

  .reorder-tree-wrap::-webkit-scrollbar {
    width: 6px;
  }

  .reorder-tree-wrap::-webkit-scrollbar-thumb {
    background: #dcdfe6;
    border-radius: 999px;
  }

  .reorder-tree {
    --el-tree-node-hover-bg-color: #f5f8ff;
  }

  .reorder-tree :deep(.el-tree-node__content) {
    height: 40px;
    padding-right: 10px;
    margin-bottom: 0;
    border-bottom: 1px solid #f2f3f7;
    border-radius: 0;
  }

  .reorder-tree :deep(.el-tree-node__expand-icon) {
    margin-right: 2px;
    font-size: 14px;
  }

  .reorder-tree-row {
    display: flex;
    flex: 1;
    gap: 7px;
    align-items: center;
    min-width: 0;
    height: 40px;
    font-size: 13px;
    font-weight: 400;
    color: #606266;
    cursor: grab;
  }

  .reorder-tree-row.is-root {
    font-weight: 500;
    color: #303133;
  }

  .reorder-tree-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .reorder-group-tag {
    flex: none;
    padding: 1px 6px;
    font-size: 10px;
    font-weight: 500;
    line-height: 16px;
    color: #8a919f;
    background: #edf0f4;
    border-radius: 4px;
  }

  .reorder-tree-count {
    margin-left: auto;
    font-size: 12px;
    font-weight: 400;
    color: #a0a4ad;
    white-space: nowrap;
  }

  .drag-handle {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 24px;
    color: #c0c4cc;
    cursor: grab;
  }

  .drag-handle:hover {
    color: var(--el-color-primary);
  }

  .drag-handle:active {
    cursor: grabbing;
  }
</style>
