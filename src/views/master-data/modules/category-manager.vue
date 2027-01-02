<!-- 资料管理：品类字典（最多三级：一级分组 → 二级品类 → 三级款型） -->
<template>
  <div class="flex flex-col">
    <div class="flex shrink-0 flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-base font-semibold text-g-800">品类字典</h3>
        <p class="mt-1 text-xs leading-5 text-g-500">
          品类最多支持三级：一级分组（如 亚克力 / 纸品）、二级品类（如 亚克力立牌 /
          色纸）和三级款型（如 编队立牌 / 场景立绘立牌）；没有子品类的可直接作为商品品类（如
          徽章）。 新增或改名后会立即同步到库存筛选和新增 / 编辑弹窗；正在被商品使用的品类不能删除。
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

    <div class="category-tools">
      <ElInput
        v-model="keyword"
        class="category-search"
        clearable
        placeholder="搜索品类名称"
        :prefix-icon="Search"
      />
      <ElButton :icon="allExpanded ? Fold : Expand" @click="toggleExpandAll">
        {{ allExpanded ? '全部收起' : '全部展开' }}
      </ElButton>
      <span class="category-tool-count">共 {{ flatCategoryTree.length }} 个品类</span>
    </div>

    <div class="mt-3">
      <ElTable
        ref="tableRef"
        v-loading="store.loading"
        :data="filteredCategoryTree"
        row-key="id"
        :tree-props="{ children: 'children' }"
        :row-class-name="tableRowClassName"
        default-expand-all
        class="category-table w-full"
        :empty-text="keyword.trim() ? '没有找到匹配的品类' : '暂无品类'"
        @row-click="handleRowClick"
      >
        <ElTableColumn label="品类名称" min-width="260">
          <template #default="{ row }">
            <span class="cat-cell" :class="{ 'is-group': row.childCount > 0 }">
              <span class="cat-name">{{ row.name }}</span>
              <span v-if="row.childCount > 0" class="cat-group-tag">分组</span>
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn label="商品款式数" min-width="190">
          <template #default="{ row }">
            <span class="cat-count">{{ row.totalCount }}</span>
            <span v-if="row.childCount > 0" class="cat-count-note">
              含 {{ row.childCount }} 个子品类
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
              v-if="hasAuth('master-data:add') && row.depth < 3"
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

      <div class="mobile-category-list">
        <div
          v-for="row in flatCategoryTree"
          :key="row.id"
          class="mobile-cat-card"
          :style="{ marginLeft: `${(row.depth - 1) * 14}px` }"
        >
          <div class="mobile-cat-head">
            <div class="mobile-cat-title">
              <span class="cat-name">{{ row.name }}</span>
              <span v-if="row.childCount > 0" class="cat-group-tag">分组</span>
            </div>
            <span class="mobile-cat-count">{{ row.totalCount }} 款</span>
          </div>
          <div v-if="row.childCount > 0" class="mobile-cat-sub">
            含 {{ row.childCount }} 个子品类
          </div>
          <div class="mobile-cat-actions">
            <ElButton
              v-if="hasAuth('master-data:add') && row.depth < 3"
              type="primary"
              link
              size="small"
              @click="openCreate(row)"
            >
              添加子品类
            </ElButton>
            <ElButton
              v-if="hasAuth('master-data:edit')"
              type="primary"
              link
              size="small"
              @click="openEdit(row)"
            >
              编辑
            </ElButton>
            <ElButton
              v-if="hasAuth('master-data:delete')"
              type="danger"
              link
              size="small"
              @click="remove(row)"
            >
              删除
            </ElButton>
          </div>
        </div>
      </div>
    </div>

    <ElDialog
      v-model="dialogVisible"
      :title="editingId == null ? '新增品类' : '编辑品类'"
      width="min(440px, 94vw)"
      destroy-on-close
      :close-on-click-modal="false"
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
        <ElFormItem label="上级品类（选填，最多三级）">
          <ElSelect
            v-model="form.parentId"
            clearable
            filterable
            placeholder="不选则作为一级品类"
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
      :close-on-click-modal="false"
    >
      <div class="reorder-tip">
        <span class="reorder-tip-dot"></span>
        拖动左侧手柄调整顺序：最多三级，可拖到其他品类下或拖出分组（不能移动到自己的子品类下）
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
                分组
              </span>
              <span class="reorder-tree-count">
                <template v-if="(node.data.children?.length ?? 0) > 0">
                  {{ getTreeNodeTotal(node.data) }} 款 · {{ node.data.children.length }} 个子品类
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
  import { Expand, Fold, Plus, Search, Sort } from '@element-plus/icons-vue'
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
    depth: number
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

  const MAX_CATEGORY_DEPTH = 3
  const keyword = ref('')
  const allExpanded = ref(true)

  const categoryDepth = (id: number) => {
    const byId = new Map(store.categories.map((item) => [item.id, item]))
    let depth = 0
    let current = byId.get(id)
    const seen = new Set<number>()
    while (current && !seen.has(current.id)) {
      seen.add(current.id)
      depth++
      current = current.parentId == null ? undefined : byId.get(current.parentId)
    }
    return depth
  }

  const isDescendant = (ancestorId: number, id: number) => {
    const byId = new Map(store.categories.map((item) => [item.id, item]))
    let current = byId.get(id)
    const seen = new Set<number>()
    while (current?.parentId != null && !seen.has(current.id)) {
      if (current.parentId === ancestorId) return true
      seen.add(current.id)
      current = byId.get(current.parentId)
    }
    return false
  }

  const subtreeHeight = (rootId: number): number => {
    const childrenByParent = new Map<number, number[]>()
    for (const item of store.categories) {
      if (item.parentId == null) continue
      const children = childrenByParent.get(item.parentId) ?? []
      children.push(item.id)
      childrenByParent.set(item.parentId, children)
    }
    const height = (id: number, seen: Set<number>): number => {
      if (seen.has(id)) return 0
      const next = new Set(seen)
      next.add(id)
      return (childrenByParent.get(id) ?? []).reduce(
        (max, childId) => Math.max(max, 1 + height(childId, next)),
        0
      )
    }
    return height(rootId, new Set())
  }

  const parentOptions = computed(() => {
    const maxParentDepth =
      MAX_CATEGORY_DEPTH - 1 - (editingId.value == null ? 0 : subtreeHeight(editingId.value))
    return store.categories.filter((item) => {
      if (
        editingId.value != null &&
        (item.id === editingId.value || isDescendant(editingId.value, item.id))
      ) {
        return false
      }
      return categoryDepth(item.id) <= maxParentDepth
    })
  })

  const categoryTree = computed<CategoryTreeNode[]>(() => {
    const idSet = new Set(store.categories.map((item) => item.id))
    const childrenByParent = new Map<number, InventoryCategory[]>()
    for (const item of store.categories) {
      if (item.parentId == null || !idSet.has(item.parentId)) continue
      const children = childrenByParent.get(item.parentId) ?? []
      children.push(item)
      childrenByParent.set(item.parentId, children)
    }
    const build = (category: InventoryCategory, depth: number): CategoryTreeNode => {
      const children = (childrenByParent.get(category.id) ?? []).map((child) =>
        build(child, depth + 1)
      )
      const node: CategoryTreeNode = {
        ...category,
        depth,
        childCount: children.length,
        totalCount:
          (category.itemCount ?? 0) + children.reduce((sum, child) => sum + child.totalCount, 0)
      }
      if (children.length > 0) node.children = children
      return node
    }
    return store.categories
      .filter((item) => item.parentId == null || !idSet.has(item.parentId))
      .map((item) => build(item, 1))
  })

  const filteredCategoryTree = computed<CategoryTreeNode[]>(() => {
    const kw = keyword.value.trim().toLowerCase()
    if (!kw) return categoryTree.value
    const filterNodes = (nodes: CategoryTreeNode[]): CategoryTreeNode[] => {
      const result: CategoryTreeNode[] = []
      for (const node of nodes) {
        if (node.name.toLowerCase().includes(kw)) {
          result.push(node)
          continue
        }
        const children = node.children?.length ? filterNodes(node.children) : []
        if (children.length) result.push({ ...node, children })
      }
      return result
    }
    return filterNodes(categoryTree.value)
  })

  const flatCategoryTree = computed<CategoryTreeNode[]>(() => {
    const rows: CategoryTreeNode[] = []
    const walk = (nodes: CategoryTreeNode[]) => {
      for (const node of nodes) {
        rows.push(node)
        if (node.children?.length) walk(node.children)
      }
    }
    walk(filteredCategoryTree.value)
    return rows
  })

  const expandAllRows = (expanded: boolean) => {
    const parents = flatCategoryTree.value.filter((node) => node.children?.length)
    parents.forEach((node) => tableRef.value?.toggleRowExpansion(node, expanded))
  }

  const toggleExpandAll = () => {
    allExpanded.value = !allExpanded.value
    nextTick(() => expandAllRows(allExpanded.value))
  }

  watch(keyword, () => {
    if (keyword.value.trim()) allExpanded.value = true
    nextTick(() => expandAllRows(allExpanded.value))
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

  const openCreate = (parent?: InventoryCategory & { depth?: number }) => {
    editingId.value = null
    form.name = ''
    const parentDepth = parent ? categoryDepth(parent.id) : null
    form.parentId =
      parent && parentDepth != null && parentDepth < MAX_CATEGORY_DEPTH ? parent.id : null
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
    const walk = (nodes: CategoryTreeNode[]) => {
      for (const node of nodes) {
        ids.push(node.id)
        if (node.children?.length) walk(node.children)
      }
    }
    walk(categoryTree.value)
    return ids
  }

  /* -------------------------------- 调整顺序 -------------------------------- */

  const reorderVisible = ref(false)
  const savingReorder = ref(false)
  const reorderTreeData = ref<ReorderTreeNode[]>([])
  const reorderInitialNodes = ref<Array<{ id: number; parentId: number | null }>>([])
  const reorderChangeTick = ref(0)

  const buildReorderTree = (): ReorderTreeNode[] => {
    const idSet = new Set(store.categories.map((item) => item.id))
    const childrenByParent = new Map<number, InventoryCategory[]>()
    for (const item of store.categories) {
      if (item.parentId == null || !idSet.has(item.parentId)) continue
      const children = childrenByParent.get(item.parentId) ?? []
      children.push(item)
      childrenByParent.set(item.parentId, children)
    }
    const build = (item: InventoryCategory): ReorderTreeNode => {
      const children = (childrenByParent.get(item.id) ?? []).map(build)
      return children.length > 0 ? { ...item, children } : { ...item }
    }
    return store.categories
      .filter((item) => item.parentId == null || !idSet.has(item.parentId))
      .map(build)
  }

  const flattenReorderTree = (tree: ReorderTreeNode[]) => {
    const nodes: Array<{ id: number; parentId: number | null }> = []
    const walk = (items: ReorderTreeNode[], parentId: number | null) => {
      for (const item of items) {
        nodes.push({ id: item.id, parentId })
        if (item.children?.length) walk(item.children, item.id)
      }
    }
    walk(tree, null)
    return nodes
  }

  const getTreeNodeTotal = (node: ReorderTreeNode): number => {
    if (!node.children?.length) return node.itemCount ?? 0
    return (
      (node.itemCount ?? 0) + node.children.reduce((sum, child) => sum + getTreeNodeTotal(child), 0)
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

  const nodeHeight = (node: any): number => {
    const children: any[] = node?.data?.children ?? []
    if (!children.length) return 0
    return 1 + Math.max(...children.map((child) => nodeHeight(child)))
  }
  const nodeContains = (ancestor: any, target: any): boolean => {
    if (ancestor === target || ancestor?.data?.id === target?.data?.id) return true
    return (ancestor?.childNodes ?? []).some((child: any) => nodeContains(child, target))
  }

  /** 拖动后整体层级不能超过三级，且不能移动到自己的子品类下 */
  const allowDrag = () => true
  const allowDrop = (draggingNode: any, dropNode: any, type: 'prev' | 'inner' | 'next') => {
    if (nodeContains(draggingNode, dropNode)) return false
    const height = nodeHeight(draggingNode)
    const newDepth = type === 'inner' ? dropNode.level + 1 : dropNode.level
    return newDepth + height <= MAX_CATEGORY_DEPTH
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
      ? `「${row.name}」下有 ${row.childCount} 个子品类，删除后这些子品类会保留并变成未分组，确定删除吗？`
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
  .category-tools {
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

  .category-search {
    width: 240px;
  }

  .category-tool-count {
    margin-left: auto;
    font-size: 12px;
    color: var(--art-gray-400);
  }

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

  .mobile-category-list {
    display: none;
  }

  @media (width <= 800px) {
    .category-tools {
      align-items: stretch;
    }

    .category-search {
      flex: 1 1 100%;
      width: 100%;
    }

    .category-tool-count {
      margin-left: 0;
    }

    .category-table {
      display: none;
    }

    .mobile-category-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 12px;
    }

    .mobile-cat-card {
      padding: 10px 12px;
      background: var(--default-box-color);
      border: 1px solid var(--art-gray-200);
      border-radius: 10px;
    }

    .mobile-cat-head {
      display: flex;
      gap: 8px;
      align-items: center;
      justify-content: space-between;
    }

    .mobile-cat-title {
      display: flex;
      gap: 6px;
      align-items: center;
      min-width: 0;
    }

    .mobile-cat-title .cat-name {
      overflow: hidden;
      font-size: 13px;
      color: var(--art-gray-800);
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .mobile-cat-count {
      flex: none;
      font-size: 12px;
      font-weight: 500;
      color: var(--art-gray-700);
    }

    .mobile-cat-sub {
      margin-top: 2px;
      font-size: 11px;
      color: var(--art-gray-400);
    }

    .mobile-cat-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 2px 10px;
      justify-content: flex-end;
      padding-top: 6px;
      margin-top: 6px;
      border-top: 1px solid var(--art-gray-100);
    }

    .mobile-cat-actions .el-button {
      height: 24px;
      padding: 0 2px;
      margin-left: 0;
    }

    .mobile-cat-actions .el-button + .el-button {
      margin-left: 0;
    }
  }
</style>
