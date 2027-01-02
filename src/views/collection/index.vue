<!-- 我的库存：每个账号独立的收藏库存，不参与出售 -->
<template>
  <div class="collection-page">
    <header class="page-heading">
      <div>
        <h2 class="page-title">我的库存</h2>
        <p class="page-subtitle">
          每个账号独立的收藏库存，不参与出售、销售统计与可出售库存；其他账号看不到你的收藏
        </p>
      </div>
      <div class="heading-actions">
        <ArtRefreshMeta
          :updated-at="lastUpdatedAt"
          :loading="refreshing"
          @refresh="manualRefresh"
        />
        <ElButton type="primary" :icon="Plus" @click="openAdd">添加收藏</ElButton>
      </div>
    </header>

    <section class="summary-grid">
      <div class="art-card summary-card">
        <div class="summary-icon is-purple">
          <ElIcon><Goods /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">款式数</p>
          <p class="summary-value">{{ formatNumber(summary.totalSku) }}<small> 款</small></p>
          <p class="summary-foot">当前账号收藏的商品款式数</p>
        </div>
      </div>

      <div class="art-card summary-card">
        <div class="summary-icon is-blue">
          <ElIcon><Box /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">总件数</p>
          <p class="summary-value">{{ formatNumber(summary.totalQuantity) }}<small> 件</small></p>
          <p class="summary-foot">所有收藏款式的数量合计</p>
        </div>
      </div>

      <div class="art-card summary-card">
        <div class="summary-icon is-green">
          <ElIcon><Coin /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">库存货值</p>
          <p class="summary-value">{{ formatMoney(summary.totalValue) }}</p>
          <p class="summary-foot">按商品单价 × 收藏数量估算</p>
        </div>
      </div>
    </section>

    <ValueStatsCard :stats="valueStats" subtitle="按当前筛选条件下的收藏货值汇总" />

    <div class="art-card sticky-panel">
      <div
        class="filter-card"
        :class="{ 'is-mobile-expanded': filtersExpanded, 'has-batch': selectedRows.length > 0 }"
      >
        <div class="mobile-filter-bar">
          <button
            type="button"
            class="mobile-filter-toggle"
            :class="{ 'is-open': filtersExpanded }"
            :aria-expanded="filtersExpanded"
            @click="filtersExpanded = !filtersExpanded"
          >
            <ElIcon><Filter /></ElIcon>
            <span>筛选</span>
            <span v-if="activeFilterCount" class="mobile-filter-count">{{
              activeFilterCount
            }}</span>
            <ElIcon class="mobile-filter-arrow"><ArrowDown /></ElIcon>
          </button>
          <span class="mobile-filter-summary">{{
            activeFilterCount ? `已设置 ${activeFilterCount} 个筛选条件` : '未设置筛选条件'
          }}</span>
          <ElButton v-if="activeFilterCount" link type="primary" size="small" @click="resetFilters"
            >重置</ElButton
          >
        </div>
        <div class="filter-main">
          <ElInput
            v-model="filters.keyword"
            class="keyword-input"
            clearable
            placeholder="搜索名称 / SKU / 角色 / 备注"
            :prefix-icon="Search"
          />
          <ElSelect v-model="filters.ip" class="filter-select" clearable placeholder="全部 IP">
            <ElOption v-for="ip in store.ips" :key="ip.id" :label="ip.name" :value="ip.name" />
          </ElSelect>
          <ElSelect
            v-model="filters.role"
            class="filter-select"
            clearable
            filterable
            :disabled="!filters.ip"
            :placeholder="filters.ip ? '全部角色' : '请先选择 IP'"
          >
            <ElOption v-for="role in roleOptions" :key="role" :label="role" :value="role" />
          </ElSelect>
          <ElCascader
            v-model="filters.category"
            class="filter-select"
            :options="categoryOptions"
            :props="{
              emitPath: false,
              expandTrigger: 'hover',
              checkStrictly: true,
              checkOnClickNode: true,
              showPrefix: false
            }"
            clearable
            filterable
            placeholder="全部品类"
          />
          <ElSelect
            v-model="filters.theme"
            class="filter-select"
            clearable
            filterable
            placeholder="全部主题"
          >
            <ElOption
              v-for="item in store.themes"
              :key="item.id"
              :label="item.name"
              :value="item.name"
            />
          </ElSelect>
          <ElButton @click="resetFilters">重置筛选</ElButton>
        </div>
        <div v-if="(isMobile && items.length) || selectedRows.length" class="filter-batch">
          <ElCheckbox
            v-if="isMobile && items.length"
            :model-value="allPageSelected"
            @change="toggleSelectAllPage"
            >全选本页</ElCheckbox
          >
          <div v-if="selectedRows.length" class="batch-bar">
            <span class="batch-count"
              >已选 <strong>{{ selectedRows.length }}</strong> 项</span
            >
            <ElButton
              class="batch-action is-note"
              size="small"
              :icon="EditPen"
              @click="openBatchNote"
              >批量改备注</ElButton
            >
            <ElButton
              class="batch-action is-remove"
              size="small"
              :icon="Delete"
              :loading="batchRemoving"
              @click="handleBatchRemove"
              >批量移除</ElButton
            >
          </div>
        </div>
      </div>
    </div>

    <div class="art-card table-card">
      <div class="table-toolbar">
        <div class="table-caption">
          <span>收藏列表</span>
          <span class="count-badge">{{ total }}</span>
        </div>
        <div class="table-toolbar-right">
          <span class="table-hint toolbar-hint">收藏数据按账号独立保存，仅自己可见</span>
        </div>
      </div>

      <div v-if="isMobile" class="mobile-collection">
        <div v-if="items.length" class="mobile-collection-list">
          <article v-for="row in items" :key="row.inventoryItemId" class="mobile-card">
            <div class="mobile-card-head">
              <ElCheckbox
                class="mobile-check"
                :model-value="isRowSelected(row.inventoryItemId)"
                @change="toggleRowSelection(row.inventoryItemId)"
              />
              <div class="goods-cover">
                <span>{{ getCategoryMeta(row.category).emoji }}</span>
                <img
                  v-if="row.imageUrl"
                  :key="row.imageUrl"
                  :src="row.imageUrl"
                  :alt="row.name"
                  data-preview-image
                  loading="lazy"
                  @error="handleImageError"
                />
              </div>
              <div class="goods-info">
                <div class="goods-name" :title="row.name">{{ row.name }}</div>
                <div class="goods-sku">{{ row.sku }}</div>
                <div class="mobile-tags">
                  <span
                    class="category-pill"
                    :style="{
                      color: getCategoryMeta(row.category).color,
                      backgroundColor: getCategoryMeta(row.category).color + '1a'
                    }"
                  >
                    {{ row.category }}
                  </span>
                  <span v-if="row.theme" class="mobile-theme" :title="row.theme">
                    {{ row.theme }}
                  </span>
                  <span class="mobile-role"
                    >{{ row.ip }}<template v-if="row.role"> · {{ row.role }}</template></span
                  >
                </div>
              </div>
            </div>

            <div class="mobile-stats">
              <div>
                <small>数量</small>
                <strong>{{ row.quantity }} 件</strong>
              </div>
              <div>
                <small>单价</small>
                <strong>{{ formatMoney(row.price) }}</strong>
              </div>
              <div>
                <small>货值</small>
                <strong class="is-value">{{ formatMoney(row.price * row.quantity) }}</strong>
              </div>
              <div>
                <small>更新时间</small>
                <strong class="is-text">{{ formatDateTime(row.updatedAt) }}</strong>
              </div>
            </div>

            <div v-if="row.note" class="mobile-note">备注：{{ row.note }}</div>

            <div class="mobile-actions">
              <ElButton size="small" type="primary" plain @click="openEdit(row)">编辑</ElButton>
              <ElButton size="small" type="danger" plain @click="handleRemove(row)">移除</ElButton>
            </div>
          </article>
        </div>
        <ElEmpty v-else description="还没有收藏商品" :image-size="80" />
        <div v-if="total > 0" class="mobile-pagination">
          <ElPagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :total="total"
            layout="total, prev, pager, next"
            :pager-count="5"
          />
        </div>
      </div>

      <ArtTable
        v-else
        ref="tableRef"
        :data="items"
        row-key="inventoryItemId"
        class="w-full"
        :loading="loading"
        :show-table-header="false"
        sticky-header
        scrollbar-always-on
        :pagination-options="{ align: 'right' }"
        :border="false"
        :stripe="false"
        :pagination="{ current: currentPage, size: pageSize, total }"
        :default-sort="DEFAULT_INVENTORY_SORT"
        empty-text="还没有收藏商品"
        @pagination:current-change="currentPage = $event"
        @pagination:size-change="pageSize = $event"
        @sort-change="handleSortChange"
        @selection-change="handleSelectionChange"
      >
        <ElTableColumn type="selection" width="46" align="center" />
        <ElTableColumn label="商品" min-width="260">
          <template #default="{ row }">
            <div class="goods-cell">
              <div class="goods-cover">
                <span>{{ getCategoryMeta(row.category).emoji }}</span>
                <img
                  v-if="row.imageUrl"
                  :key="row.imageUrl"
                  :src="row.imageUrl"
                  :alt="row.name"
                  data-preview-image
                  loading="lazy"
                  @error="handleImageError"
                />
              </div>
              <div class="goods-info">
                <div class="goods-name" :title="row.name">{{ row.name }}</div>
                <div class="goods-sku">{{ row.sku }}</div>
              </div>
            </div>
          </template>
        </ElTableColumn>

        <ElTableColumn label="IP / 角色" min-width="130">
          <template #default="{ row }">
            <div class="ip-cell">
              <span class="ip-name">{{ row.ip }}</span>
              <span class="role-name" :title="row.role">{{ row.role || '—' }}</span>
            </div>
          </template>
        </ElTableColumn>

        <ElTableColumn
          label="品类"
          prop="category"
          width="150"
          sortable="custom"
          :sort-orders="INVENTORY_SORT_ORDERS"
        >
          <template #default="{ row }">
            <span
              class="category-pill"
              :style="{
                color: getCategoryMeta(row.category).color,
                backgroundColor: getCategoryMeta(row.category).color + '1a'
              }"
            >
              {{ row.category }}
            </span>
          </template>
        </ElTableColumn>

        <ElTableColumn
          label="主题"
          prop="theme"
          min-width="130"
          sortable="custom"
          :sort-orders="INVENTORY_SORT_ORDERS"
        >
          <template #default="{ row }">
            <span class="series-name" :title="row.theme || ''">{{ row.theme || '—' }}</span>
          </template>
        </ElTableColumn>

        <ElTableColumn
          label="数量"
          prop="quantity"
          width="120"
          sortable="custom"
          :sort-orders="INVENTORY_SORT_ORDERS"
        >
          <template #default="{ row }">
            <span class="quantity-text">{{ row.quantity }}</span>
            <span class="quantity-unit"> 件</span>
          </template>
        </ElTableColumn>

        <ElTableColumn label="单价" width="110">
          <template #default="{ row }">
            <span class="price-text">{{ formatMoney(row.price) }}</span>
          </template>
        </ElTableColumn>

        <ElTableColumn label="货值" width="120">
          <template #default="{ row }">
            <span class="value-text">{{ formatMoney(row.price * row.quantity) }}</span>
          </template>
        </ElTableColumn>

        <ElTableColumn label="备注" min-width="180">
          <template #default="{ row }">
            <span class="note-text" :title="row.note">{{ row.note || '—' }}</span>
          </template>
        </ElTableColumn>

        <ElTableColumn label="更新时间" width="160">
          <template #default="{ row }">
            <span class="time-text">{{ formatDateTime(row.updatedAt) }}</span>
          </template>
        </ElTableColumn>

        <ElTableColumn label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" size="small" @click="openEdit(row)">编辑</ElButton>
            <ElButton link type="danger" size="small" @click="handleRemove(row)">移除</ElButton>
          </template>
        </ElTableColumn>
      </ArtTable>
    </div>

    <MerchQuickPickDialog
      v-model="addVisible"
      mode="collection"
      @saved="loadCollection"
      @create="goAddMerch"
    />

    <!-- 编辑收藏 -->
    <ElDialog
      v-model="editVisible"
      title="编辑收藏"
      width="min(460px, 94vw)"
      align-center
      destroy-on-close
      :close-on-click-modal="false"
    >
      <div v-if="editingItem" class="edit-item-name">{{ editingItem.name }}</div>
      <ElForm label-position="top">
        <ElFormItem label="数量" required>
          <ElInputNumber
            v-model="editForm.quantity"
            :min="1"
            :max="99999"
            :precision="0"
            controls-position="right"
            style="width: 100%"
          />
        </ElFormItem>
        <ElFormItem label="收藏备注">
          <ElInput
            v-model="editForm.note"
            maxlength="200"
            show-word-limit
            placeholder="选填，例如：入手渠道、品相、摆放位置等"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="editVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="editSaving" @click="submitEdit">保存修改</ElButton>
      </template>
    </ElDialog>

    <!-- 批量修改备注 -->
    <ElDialog
      v-model="batchNoteVisible"
      title="批量修改备注"
      width="min(480px, 94vw)"
      align-center
      destroy-on-close
      :close-on-click-modal="false"
    >
      <div class="edit-item-name">已选 {{ selectedRows.length }} 款收藏，将统一修改备注</div>
      <ElForm label-position="top">
        <ElFormItem label="统一备注">
          <ElInput
            v-model="batchNote"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="输入统一备注，留空则清空所选商品的备注"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="batchNoteVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="batchNoteSaving" @click="submitBatchNote"
          >保存备注</ElButton
        >
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import {
    ArrowDown,
    Box,
    Coin,
    Delete,
    EditPen,
    Filter,
    Goods,
    Plus,
    Search
  } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { useMediaQuery } from '@vueuse/core'
  import {
    fetchCollectionPage,
    fetchCollectionValueStats,
    removeCollectionItem,
    removeCollectionItems,
    updateCollectionItem,
    updateCollectionItemsNote,
    type CollectionItem,
    type CollectionQuery,
    type CollectionSortField,
    type CollectionSortOrder
  } from '@/api/collection'
  import type { ValueStats } from '@/types/inventory'
  import {
    DEFAULT_INVENTORY_SORT,
    INVENTORY_SORT_ORDERS,
    buildCategoryCascaderOptions,
    getCategoryMeta,
    getRoleNamesByVersionDesc
  } from '@/config/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { formatDateTime, formatMoney, formatNumber } from '@/utils/inventory'
  import MerchQuickPickDialog from '../inventory/modules/merch-quick-pick-dialog.vue'
  import ValueStatsCard from '../inventory/modules/value-stats-card.vue'
  import ArtRefreshMeta from '@/components/core/others/art-refresh-meta/index.vue'
  import { useAutoRefresh } from '@/hooks/core/useAutoRefresh'

  defineOptions({ name: 'Collection' })

  const store = useInventoryStore()
  const router = useRouter()
  const isMobile = useMediaQuery('(max-width: 800px)')

  const loading = ref(false)
  const items = ref<CollectionItem[]>([])
  const total = ref(0)
  const currentPage = ref(1)
  const pageSize = ref(10)
  const summary = reactive({ totalSku: 0, totalQuantity: 0, totalValue: 0 })
  const valueStats = ref<ValueStats>({
    totalValue: 0,
    byIp: [],
    byCategory: [],
    byTheme: [],
    byRole: []
  })
  const sortBy = ref<CollectionSortField | ''>('category')
  const sortOrder = ref<CollectionSortOrder | ''>('desc')
  const sortableFields: CollectionSortField[] = ['category', 'theme', 'quantity']

  const filters = reactive({
    keyword: '',
    ip: '',
    role: '',
    category: '',
    theme: ''
  })
  const filtersExpanded = ref(false)
  const activeFilterCount = computed(
    () =>
      [filters.keyword.trim(), filters.ip, filters.role, filters.category, filters.theme].filter(
        Boolean
      ).length
  )
  const categoryOptions = computed(() => buildCategoryCascaderOptions(store.categories))

  const roleOptions = computed(() => {
    const currentIp = store.ips.find((ip) => ip.name === filters.ip)
    if (!currentIp) return []
    return getRoleNamesByVersionDesc(store.characters, currentIp.id)
  })

  const buildQuery = (): CollectionQuery => {
    const query: CollectionQuery = { current: currentPage.value, size: pageSize.value }
    if (filters.keyword.trim()) query.keyword = filters.keyword.trim()
    if (filters.ip) query.ip = filters.ip
    if (filters.role) query.role = filters.role
    if (filters.category) query.category = filters.category
    if (filters.theme) query.theme = filters.theme
    if (sortBy.value && sortOrder.value) {
      query.sortBy = sortBy.value
      query.sortOrder = sortOrder.value
    }
    return query
  }

  const loadCollection = async () => {
    if (filterTimer) {
      clearTimeout(filterTimer)
      filterTimer = undefined
    }
    loading.value = true
    try {
      const query = buildQuery()
      const [result, stats] = await Promise.all([
        fetchCollectionPage(query),
        fetchCollectionValueStats(query).catch(() => null)
      ])
      items.value = result.items
      total.value = result.total
      Object.assign(summary, result.summary)
      if (stats) valueStats.value = stats
      if (currentPage.value > 1 && result.items.length === 0) {
        currentPage.value = Math.max(1, Math.ceil(result.total / pageSize.value))
      }
      clearSelection()
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '加载收藏失败，请稍后重试')
    } finally {
      loading.value = false
    }
  }

  let filterTimer: ReturnType<typeof setTimeout> | undefined
  const scheduleLoad = (delay = 0) => {
    if (filterTimer) clearTimeout(filterTimer)
    filterTimer = setTimeout(() => {
      filterTimer = undefined
      void loadCollection()
    }, delay)
  }

  watch([currentPage, pageSize], () => scheduleLoad())

  watch(
    filters,
    () => {
      if (currentPage.value !== 1) currentPage.value = 1
      scheduleLoad(300)
    },
    { deep: true }
  )

  watch(
    () => filters.ip,
    () => {
      if (!filters.ip || (filters.role && !roleOptions.value.includes(filters.role))) {
        filters.role = ''
      }
    }
  )

  onBeforeUnmount(() => {
    if (filterTimer) clearTimeout(filterTimer)
  })

  const refreshCollectionPage = async () => {
    await Promise.all([store.fetchDictionaries(), store.fetchMerchItems(), loadCollection()])
  }

  const { refreshing, lastUpdatedAt, manualRefresh, markUpdated } =
    useAutoRefresh(refreshCollectionPage)

  /* -------------------------------- 批量选择 -------------------------------- */

  const tableRef = ref<{ elTableRef?: { clearSelection?: () => void } } | null>(null)
  const selectedIds = ref<number[]>([])
  const batchRemoving = ref(false)
  const selectedRows = computed(() =>
    items.value.filter((row) => selectedIds.value.includes(row.inventoryItemId))
  )
  const allPageSelected = computed(
    () =>
      items.value.length > 0 &&
      items.value.every((row) => selectedIds.value.includes(row.inventoryItemId))
  )
  const isRowSelected = (id: number) => selectedIds.value.includes(id)

  const toggleRowSelection = (id: number) => {
    if (selectedIds.value.includes(id)) {
      selectedIds.value = selectedIds.value.filter((itemId) => itemId !== id)
    } else {
      selectedIds.value = [...selectedIds.value, id]
    }
  }

  const toggleSelectAllPage = (checked: boolean | string | number) => {
    selectedIds.value = checked ? items.value.map((row) => row.inventoryItemId) : []
  }

  const handleSelectionChange = (rows: CollectionItem[]) => {
    selectedIds.value = rows.map((row) => row.inventoryItemId)
  }

  const clearSelection = () => {
    tableRef.value?.elTableRef?.clearSelection?.()
    selectedIds.value = []
  }

  const resetFilters = () => {
    filters.keyword = ''
    filters.ip = ''
    filters.role = ''
    filters.category = ''
    filters.theme = ''
  }

  const handleSortChange = ({
    prop,
    order
  }: {
    prop?: string
    order?: 'ascending' | 'descending' | null
  }) => {
    if (!order || !prop || !sortableFields.includes(prop as CollectionSortField)) return
    sortBy.value = prop as CollectionSortField
    sortOrder.value = order === 'ascending' ? 'asc' : 'desc'
    if (currentPage.value !== 1) {
      currentPage.value = 1
    } else {
      void loadCollection()
    }
  }

  const handleImageError = (event: Event) => {
    ;(event.target as HTMLImageElement).style.display = 'none'
  }

  /* --------------------------------- 添加收藏 -------------------------------- */

  const addVisible = ref(false)

  const openAdd = () => {
    addVisible.value = true
  }

  const goAddMerch = () => {
    router.push({ name: 'Merch', query: { action: 'add' } })
  }

  /* --------------------------------- 编辑收藏 -------------------------------- */

  const editVisible = ref(false)
  const editSaving = ref(false)
  const editingItem = ref<CollectionItem | null>(null)
  const editForm = reactive({ quantity: 1, note: '' })

  const openEdit = (item: CollectionItem) => {
    editingItem.value = item
    editForm.quantity = item.quantity
    editForm.note = item.note || ''
    editVisible.value = true
  }

  const submitEdit = async () => {
    if (editSaving.value || !editingItem.value) return
    if (!editForm.quantity || editForm.quantity < 1) {
      ElMessage.warning('数量至少为 1')
      return
    }
    editSaving.value = true
    try {
      await updateCollectionItem(editingItem.value.inventoryItemId, {
        quantity: editForm.quantity,
        note: editForm.note.trim()
      })
      ElMessage.success('收藏已保存')
      editVisible.value = false
      await loadCollection()
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '保存收藏失败，请稍后重试')
    } finally {
      editSaving.value = false
    }
  }

  /* --------------------------------- 批量操作 -------------------------------- */

  const handleBatchRemove = () => {
    if (!selectedRows.value.length || batchRemoving.value) return
    const ids = selectedRows.value.map((row) => row.inventoryItemId)
    ElMessageBox.confirm(
      `确定将选中的 ${ids.length} 款商品移出收藏吗？移出后不影响公共商品档案和可出售库存。`,
      '批量移除收藏',
      {
        confirmButtonText: '确认移除',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
      .then(async () => {
        batchRemoving.value = true
        try {
          await removeCollectionItems(ids)
          ElMessage.success(`已移除 ${ids.length} 款收藏`)
          await loadCollection()
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '批量移除失败，请稍后重试')
        } finally {
          batchRemoving.value = false
        }
      })
      .catch(() => {})
  }

  const batchNoteVisible = ref(false)
  const batchNoteSaving = ref(false)
  const batchNote = ref('')

  const openBatchNote = () => {
    if (!selectedRows.value.length) return
    batchNote.value = ''
    batchNoteVisible.value = true
  }

  const submitBatchNote = async () => {
    if (!selectedRows.value.length || batchNoteSaving.value) return
    const ids = selectedRows.value.map((row) => row.inventoryItemId)
    batchNoteSaving.value = true
    try {
      await updateCollectionItemsNote({ ids, note: batchNote.value.trim() })
      ElMessage.success(`已修改 ${ids.length} 款收藏的备注`)
      batchNoteVisible.value = false
      await loadCollection()
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '批量修改备注失败，请稍后重试')
    } finally {
      batchNoteSaving.value = false
    }
  }

  /* --------------------------------- 移除收藏 -------------------------------- */

  const handleRemove = (item: CollectionItem) => {
    ElMessageBox.confirm(
      `确定将「${item.name}」移出收藏吗？移出后不影响公共商品档案和可出售库存。`,
      '移出收藏',
      {
        confirmButtonText: '确认移除',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
      .then(async () => {
        try {
          await removeCollectionItem(item.inventoryItemId)
          ElMessage.success('已移出收藏')
          await loadCollection()
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '移除收藏失败，请稍后重试')
        }
      })
      .catch(() => {})
  }

  onMounted(async () => {
    try {
      await Promise.all([store.fetchDictionaries(), store.fetchMerchItems()])
    } catch {
      // 字典加载失败时列表仍会提示错误
    }
    await loadCollection()
    markUpdated()
  })
</script>

<style scoped>
  .collection-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .page-heading {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: flex-end;
    justify-content: space-between;
    padding: 2px 2px 4px;
  }

  .page-title {
    margin: 0;
    font-size: 24px;
    font-weight: 600;
    color: var(--art-gray-900);
  }

  .page-subtitle {
    margin: 6px 0 0;
    font-size: 13px;
    color: var(--art-gray-500);
  }

  .heading-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
  }

  .heading-actions > .el-button.el-button {
    margin-left: 0;
    border-radius: 10px;
  }

  .summary-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
  }

  .summary-card {
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 16px 18px;
  }

  .summary-icon {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    font-size: 21px;
    border-radius: 13px;
  }

  .summary-icon.is-purple {
    color: #6f5cf0;
    background: rgb(124 108 246 / 14%);
  }

  .summary-icon.is-blue {
    color: #3494e6;
    background: rgb(91 184 245 / 16%);
  }

  .summary-icon.is-green {
    color: #18a378;
    background: rgb(63 200 165 / 15%);
  }

  .summary-body {
    min-width: 0;
  }

  .summary-label {
    margin: 0;
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .summary-value {
    margin: 4px 0 0;
    font-size: 24px;
    font-weight: 600;
    line-height: 1.1;
    color: var(--art-gray-900);
  }

  .summary-value small {
    font-size: 12px;
    font-weight: 400;
    color: var(--art-gray-500);
  }

  .summary-foot {
    margin: 6px 0 0;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .sticky-panel {
    position: sticky;
    top: 60px;
    z-index: 40;
    background: var(--default-box-color);
    border-radius: var(--custom-radius) !important;
    box-shadow: 0 6px 20px rgb(15 23 42 / 8%) !important;
  }

  .filter-card {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 10px;
    align-items: center;
    padding: 12px 16px;
  }

  .mobile-filter-bar {
    display: none;
  }

  .filter-main {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    min-width: 0;
  }

  .keyword-input {
    flex: 1.4 1 160px;
    width: auto;
    min-width: 140px;
    max-width: 260px;
  }

  .filter-select {
    flex: 1 1 112px;
    width: auto;
    min-width: 112px;
    max-width: 190px;
  }

  .filter-main :deep(.el-button) {
    flex: 0 0 auto;
    margin-left: 0;
  }

  .filter-batch {
    display: flex;
    flex: 0 0 auto;
    gap: 8px;
    align-items: center;
    margin-left: auto;
  }

  .table-card {
    padding: 18px 20px 16px;
  }

  .table-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .table-caption {
    display: flex;
    gap: 8px;
    align-items: center;
    font-size: 14px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .count-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 24px;
    height: 22px;
    padding: 0 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--el-color-primary);
    background: color-mix(in srgb, var(--el-color-primary) 12%, transparent);
    border-radius: 999px;
  }

  .table-toolbar-right {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .batch-bar {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    padding: 3px 4px 3px 10px;
    background: var(--art-gray-50, #f7f8fa);
    border: 1px solid var(--art-gray-200, #e5e9f0);
    border-radius: 999px;
  }

  .batch-count {
    padding-right: 2px;
    font-size: 12px;
    color: var(--art-gray-500);
    white-space: nowrap;
  }

  .batch-count strong {
    font-weight: 700;
    color: var(--el-color-primary);
  }

  .batch-action {
    height: 28px;
    padding: 0 12px;
    margin-left: 0;
    font-size: 12px;
    font-weight: 600;
    border-radius: 999px;
  }

  .batch-action.is-note {
    --el-button-text-color: #4b6fe8;
    --el-button-bg-color: rgb(91 143 249 / 11%);
    --el-button-border-color: rgb(91 143 249 / 22%);
    --el-button-hover-text-color: #3b5cd6;
    --el-button-hover-bg-color: rgb(91 143 249 / 18%);
    --el-button-hover-border-color: rgb(91 143 249 / 36%);
    --el-button-active-bg-color: rgb(91 143 249 / 24%);
    --el-button-active-border-color: rgb(91 143 249 / 44%);
  }

  .batch-action.is-remove {
    --el-button-text-color: #df5f68;
    --el-button-bg-color: rgb(239 125 143 / 11%);
    --el-button-border-color: rgb(239 125 143 / 24%);
    --el-button-hover-text-color: #cf4853;
    --el-button-hover-bg-color: rgb(239 125 143 / 18%);
    --el-button-hover-border-color: rgb(239 125 143 / 38%);
    --el-button-active-bg-color: rgb(239 125 143 / 24%);
    --el-button-active-border-color: rgb(239 125 143 / 46%);
  }

  .batch-action :deep(.el-icon) {
    margin-right: 3px;
  }

  .table-toolbar-right :deep(.el-button + .el-button) {
    margin-left: 0;
  }

  .table-toolbar-right .el-checkbox {
    margin-right: 0;
  }

  .table-hint {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .toolbar-hint {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .mobile-check {
    flex: none;
    height: auto;
    margin-top: 9px;
  }

  .goods-cell {
    display: flex;
    gap: 10px;
    align-items: center;
    min-width: 0;
  }

  .goods-cover {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    overflow: hidden;
    font-size: 20px;
    background: var(--art-gray-100);
    border-radius: 10px;
  }

  .goods-cover img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .goods-info {
    min-width: 0;
  }

  .goods-name {
    overflow: hidden;
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-900);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .goods-sku {
    margin-top: 3px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11px;
    color: var(--art-gray-400);
  }

  .ip-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: flex-start;
  }

  .ip-name {
    font-size: 13px;
    font-weight: 500;
    color: var(--art-gray-800);
  }

  .role-name,
  .series-name {
    max-width: 100%;
    overflow: hidden;
    font-size: 12px;
    color: var(--art-gray-500);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .series-name {
    display: block;
  }

  .category-pill {
    display: inline-flex;
    align-items: center;
    height: 22px;
    padding: 0 8px;
    font-size: 12px;
    font-weight: 500;
    border-radius: 999px;
  }

  .quantity-text {
    font-size: 15px;
    font-weight: 600;
    color: var(--art-gray-900);
  }

  .quantity-unit {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .price-text {
    font-size: 13px;
    font-weight: 500;
    color: var(--art-gray-700);
  }

  .value-text {
    font-size: 14px;
    font-weight: 600;
    color: var(--art-gray-900);
  }

  .note-text {
    display: block;
    max-width: 100%;
    overflow: hidden;
    font-size: 12px;
    color: var(--art-gray-600);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .time-text {
    font-size: 12px;
    color: var(--art-gray-500);
    white-space: nowrap;
  }

  .edit-item-name {
    padding: 10px 12px;
    margin-bottom: 14px;
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-800);
    background: var(--art-gray-50);
    border-radius: 10px;
  }

  @media (width <= 800px) {
    .collection-page {
      gap: 12px;
    }

    .page-heading {
      align-items: flex-start;
    }

    .page-title {
      font-size: 22px;
    }

    .page-subtitle {
      font-size: 12px;
    }

    .heading-actions {
      gap: 8px;
      width: 100%;
    }

    .heading-actions > .el-button {
      flex: 1;
      height: 38px;
      margin-left: 0;
      border-radius: 10px;
    }

    .summary-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .summary-card {
      gap: 8px;
      align-items: flex-start;
      padding: 12px 10px;
    }

    .summary-card:last-child:nth-child(odd) {
      grid-column: 1 / -1;
    }

    .summary-icon {
      width: 34px;
      height: 34px;
      font-size: 17px;
      border-radius: 10px;
    }

    .summary-label {
      font-size: 11px;
    }

    .summary-value {
      margin-top: 3px;
      font-size: 18px;
    }

    .summary-value small {
      font-size: 11px;
    }

    .summary-foot {
      margin-top: 4px;
      font-size: 11px;
    }

    .sticky-panel {
      border-radius: var(--custom-radius) !important;
      box-shadow: 0 6px 20px rgb(15 23 42 / 8%) !important;
    }

    .filter-card {
      gap: 8px;
      padding: 10px 12px;
    }

    .mobile-filter-bar {
      display: flex;
      gap: 8px;
      align-items: center;
      width: 100%;
      min-height: 34px;
    }

    .mobile-filter-toggle {
      display: inline-flex;
      flex: none;
      gap: 6px;
      align-items: center;
      height: 34px;
      padding: 0 12px;
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      color: var(--art-gray-700);
      cursor: pointer;
      background: var(--art-gray-100);
      border: 1px solid transparent;
      border-radius: 10px;
      transition:
        color 0.18s ease,
        background-color 0.18s ease,
        border-color 0.18s ease;
    }

    .mobile-filter-toggle.is-open {
      color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
      border-color: var(--el-color-primary-light-7);
    }

    .mobile-filter-arrow {
      font-size: 12px;
      transition: transform 0.18s ease;
    }

    .mobile-filter-toggle.is-open .mobile-filter-arrow {
      transform: rotate(180deg);
    }

    .mobile-filter-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      font-size: 11px;
      font-weight: 600;
      line-height: 1;
      color: #fff;
      background: var(--el-color-primary);
      border-radius: 999px;
    }

    .mobile-filter-summary {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      font-size: 12px;
      color: var(--art-gray-500);
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .filter-card:not(.is-mobile-expanded) .filter-main {
      display: none;
    }

    .filter-card:not(.is-mobile-expanded, .has-batch) .filter-batch {
      display: none;
    }

    .table-toolbar {
      margin-bottom: 10px;
    }

    .filter-batch {
      width: 100%;
    }

    .filter-main {
      display: grid;
      flex: 1 1 100%;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      width: 100%;
    }

    .keyword-input {
      grid-column: 1 / -1;
      width: 100% !important;
      min-width: 0;
      max-width: none;
    }

    .filter-select {
      width: 100% !important;
      min-width: 0;
      max-width: none;
    }

    .filter-main :deep(.el-button) {
      width: 100%;
      margin-left: 0;
    }

    .table-toolbar-right {
      gap: 6px;
    }

    .table-card {
      padding: 14px 12px 12px;
    }

    .toolbar-hint {
      display: none;
    }

    .mobile-collection-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mobile-card {
      padding: 12px;
      background: var(--default-box-color);
      border: 1px solid var(--art-gray-200);
      border-radius: 12px;
    }

    .mobile-card-head {
      display: flex;
      gap: 10px;
      align-items: flex-start;
    }

    .mobile-card-head .goods-cover {
      width: 48px;
      height: 48px;
      border-radius: 10px;
    }

    .mobile-card-head .goods-info {
      flex: 1;
      min-width: 0;
    }

    .mobile-card-head .goods-name {
      display: -webkit-box;
      font-size: 13px;
      line-height: 1.35;
      white-space: normal;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }

    .mobile-card-head .goods-sku {
      font-size: 11px;
      white-space: normal;
    }

    .mobile-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
      margin-top: 6px;
    }

    .mobile-tags .category-pill {
      height: 20px;
      padding: 0 7px;
      font-size: 11px;
    }

    .mobile-series,
    .mobile-role {
      max-width: 100%;
      overflow: hidden;
      font-size: 11px;
      color: var(--art-gray-500);
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .mobile-stats {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      padding: 10px 12px;
      margin-top: 10px;
      background: var(--art-gray-50);
      border-radius: 10px;
    }

    .mobile-stats div {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }

    .mobile-stats small {
      font-size: 10px;
      color: var(--art-gray-400);
    }

    .mobile-stats strong {
      font-size: 14px;
      font-weight: 700;
      color: var(--art-gray-900);
    }

    .mobile-stats strong.is-value {
      color: #18a378;
    }

    .mobile-stats strong.is-text {
      overflow: hidden;
      font-size: 12px;
      font-weight: 500;
      line-height: 1.4;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .mobile-note {
      padding: 8px 10px;
      margin-top: 8px;
      font-size: 12px;
      line-height: 1.5;
      color: var(--art-gray-600);
      word-break: break-word;
      background: var(--art-gray-50);
      border-radius: 8px;
    }

    .mobile-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
      margin-top: 10px;
    }

    .mobile-actions .el-button {
      flex: 1;
      margin-left: 0;
    }

    .mobile-pagination {
      display: flex;
      justify-content: center;
      padding-top: 12px;
    }

    .mobile-pagination :deep(.el-pagination) {
      flex-wrap: wrap;
      row-gap: 6px;
      justify-content: center;
    }
  }

  .mobile-theme {
    color: #8a6a2f;
    background: #fbf3df;
  }
</style>
