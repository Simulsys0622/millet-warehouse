<!-- 库存管理：二次元周边库存台账（第一版：查询 / 新增 / 编辑 / 删除） -->
<template>
  <div class="inventory-page">
    <header class="page-heading">
      <div>
        <h2 class="page-title">库存管理</h2>
        <p class="page-subtitle">全店共享的可出售库存 · 所有账号看到并操作同一份库存数据</p>
      </div>
      <div class="heading-actions">
        <ArtRefreshMeta
          :updated-at="lastUpdatedAt"
          :loading="refreshing"
          @refresh="manualRefresh"
        />
        <ElButton v-if="hasAuth('merch:add')" :icon="Plus" @click="goAddMerch">新增周边</ElButton>
        <ElButton
          v-if="hasAuth('inventory:edit')"
          type="primary"
          :icon="Download"
          class="add-btn"
          @click="quickVisible = true"
        >
          快速入库
        </ElButton>
      </div>
    </header>

    <!-- 概览卡片 -->
    <section class="summary-grid">
      <div class="art-card summary-card">
        <div class="summary-icon is-purple">
          <ElIcon><Goods /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">在库商品</p>
          <p class="summary-value">{{ formatNumber(summary.totalSku) }}<small> 款</small></p>
          <p class="summary-foot"
            >在售 {{ summary.onSaleCount }} 款 · 停售 {{ summary.offShelfCount }} 款</p
          >
        </div>
      </div>

      <div class="art-card summary-card">
        <div class="summary-icon is-blue">
          <ElIcon><Box /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">库存总件数</p>
          <p class="summary-value">{{ formatNumber(summary.totalStock) }}<small> 件</small></p>
          <p class="summary-foot">所有商品库存合计</p>
        </div>
      </div>

      <div class="art-card summary-card">
        <div class="summary-icon is-green">
          <ElIcon><Coin /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">库存货值</p>
          <p class="summary-value">{{ formatMoney(summary.totalValue) }}</p>
          <p class="summary-foot">按当前成本价估算</p>
        </div>
      </div>

      <div class="art-card summary-card" :class="{ 'is-alert': summary.outCount > 0 }">
        <div class="summary-icon is-orange">
          <ElIcon><Warning /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">售罄商品</p>
          <p class="summary-value"> {{ formatNumber(summary.outCount) }}<small> 款</small> </p>
          <p class="summary-foot">
            <template v-if="summary.outCount > 0">在售但库存为 0，记得及时补货</template>
            <template v-else>库存充足，安心吃谷</template>
          </p>
        </div>
      </div>
    </section>

    <ValueStatsCard
      :stats="valueStats"
      subtitle="按当前可出售库存货值汇总，方便查看各品类压货情况"
    />

    <!-- 搜索筛选与批量操作 -->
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
            placeholder="搜索名称 / SKU / 角色 / 主题"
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
          <ElSelect v-model="filters.level" class="filter-select" clearable placeholder="库存状态">
            <ElOption label="库存正常" value="ok" />
            <ElOption label="已售罄" value="out" />
            <ElOption label="已停售" value="off" />
          </ElSelect>
          <ElButton @click="resetFilters">重置筛选</ElButton>
        </div>
        <div v-if="selectedRows.length && hasAuth('inventory:remove')" class="filter-batch">
          <ElButton
            type="danger"
            plain
            size="small"
            :loading="batchRemoving"
            @click="handleBatchRemove"
          >
            批量删除（{{ selectedRows.length }}）
          </ElButton>
        </div>
      </div>
    </div>

    <!-- 库存列表 -->
    <div class="art-card table-card">
      <div class="table-toolbar">
        <div class="table-caption">
          <span>库存列表</span>
          <span class="count-badge">{{ store.inventoryTotal }}</span>
        </div>
        <div class="table-toolbar-right">
          <span class="table-hint"
            >周边档案与可出售库存全账号共享，「我的库存」为各账号独立数据；库存状态：在售且库存为 0
            为「已售罄」，其余在售为「库存正常」</span
          >
        </div>
      </div>

      <div v-if="isMobile" class="mobile-inventory">
        <div v-if="store.items.length" class="mobile-inventory-list">
          <article v-for="row in store.items" :key="row.id" class="mobile-card">
            <div class="mobile-card-head">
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
                  <span class="mobile-role"
                    >{{ row.ip }}<template v-if="row.role"> · {{ row.role }}</template></span
                  >
                  <span v-if="row.theme" class="mobile-theme">{{ row.theme }}</span>
                </div>
              </div>
              <span class="status-badge" :class="{ 'is-off': row.status === 'off_shelf' }">
                <i></i>{{ getStatusText(row.status) }}
              </span>
            </div>

            <div class="mobile-stats">
              <div>
                <small>成本价</small>
                <strong>{{ formatMoney(row.price) }}</strong>
              </div>
              <div>
                <small>库存</small>
                <strong :class="{ 'is-zero': row.stock <= 0 }">{{ row.stock }} 件</strong>
              </div>
            </div>

            <div class="mobile-actions">
              <ElButton
                v-if="canSell"
                size="small"
                type="success"
                plain
                :disabled="row.stock <= 0"
                @click="openSale(row)"
                >售出</ElButton
              >
              <ElButton
                v-if="hasAuth('inventory:edit')"
                size="small"
                type="primary"
                plain
                @click="openEdit(row)"
                >编辑</ElButton
              >
              <ElButton
                v-if="hasAuth('inventory:remove')"
                size="small"
                type="danger"
                plain
                @click="handleRemoveStock(row)"
                >移除</ElButton
              >
            </div>
          </article>
        </div>
        <ElEmpty v-else :description="tableEmptyText" :image-size="80" />
        <div v-if="store.inventoryTotal > 0" class="mobile-pagination">
          <ElPagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :total="store.inventoryTotal"
            layout="total, prev, pager, next"
            :pager-count="5"
          />
        </div>
      </div>

      <ArtTable
        v-else
        ref="tableRef"
        :data="store.items"
        row-key="id"
        class="inventory-table"
        :loading="store.loading"
        :show-table-header="false"
        sticky-header
        scrollbar-always-on
        :pagination-options="{ align: 'right' }"
        :border="false"
        :stripe="false"
        :pagination="{ current: currentPage, size: pageSize, total: store.inventoryTotal }"
        :empty-text="tableEmptyText"
        :default-sort="DEFAULT_INVENTORY_SORT"
        @pagination:current-change="currentPage = $event"
        @pagination:size-change="pageSize = $event"
        @sort-change="handleSortChange"
        @selection-change="handleSelectionChange"
      >
        <ElTableColumn type="selection" width="46" align="center" />
        <ElTableColumn label="商品" min-width="250">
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
          width="160"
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
          width="130"
          sortable="custom"
          :sort-orders="INVENTORY_SORT_ORDERS"
        >
          <template #default="{ row }">
            <span class="series-name" :title="row.theme || ''">{{ row.theme || '—' }}</span>
          </template>
        </ElTableColumn>

        <ElTableColumn
          label="成本价"
          prop="price"
          width="150"
          sortable="custom"
          :sort-orders="INVENTORY_SORT_ORDERS"
        >
          <template #default="{ row }">
            <span class="price-text">{{ formatMoney(row.price) }}</span>
          </template>
        </ElTableColumn>

        <ElTableColumn
          label="库存"
          prop="stock"
          width="150"
          sortable="custom"
          :sort-orders="INVENTORY_SORT_ORDERS"
        >
          <template #default="{ row }">
            <span class="stock-num">{{ row.stock }}</span>
            <span class="stock-unit">件</span>
          </template>
        </ElTableColumn>

        <ElTableColumn
          label="状态"
          prop="status"
          width="150"
          sortable="custom"
          :sort-orders="INVENTORY_SORT_ORDERS"
        >
          <template #default="{ row }">
            <span class="status-badge" :class="{ 'is-off': row.status === 'off_shelf' }">
              <i></i>{{ getStatusText(row.status) }}
            </span>
          </template>
        </ElTableColumn>

        <ElTableColumn label="操作" width="190" fixed="right">
          <template #default="{ row }">
            <ElButton
              v-if="canSell"
              link
              type="success"
              size="small"
              :disabled="row.stock <= 0"
              @click="openSale(row)"
              >售出</ElButton
            >
            <ElButton
              v-if="hasAuth('inventory:edit')"
              link
              type="primary"
              size="small"
              @click="openEdit(row)"
              >编辑</ElButton
            >
            <ElButton
              v-if="hasAuth('inventory:remove')"
              link
              type="danger"
              size="small"
              @click="handleRemoveStock(row)"
              >移除</ElButton
            >
          </template>
        </ElTableColumn>
      </ArtTable>
    </div>

    <InventoryDialog
      v-model="dialogVisible"
      :mode="dialogMode"
      :item="editingItem"
      @saved="reloadInventoryData"
    />
    <MerchQuickPickDialog
      v-model="quickVisible"
      mode="stock"
      @create="goAddMerch"
      @saved="reloadInventoryData"
    />
    <SaleDialog v-model="saleVisible" :item="saleItem" @saved="handleSaleSaved" />
  </div>
</template>

<script setup lang="ts">
  import {
    ArrowDown,
    Search,
    Plus,
    Download,
    Goods,
    Box,
    Coin,
    Warning,
    Filter
  } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { useMediaQuery } from '@vueuse/core'
  import type {
    InventoryItem,
    InventoryPageQuery,
    InventorySortField,
    InventorySortOrder,
    StockLevel,
    ValueStats
  } from '@/types/inventory'
  import { fetchInventoryValueStats } from '@/api/inventory'
  import {
    DEFAULT_INVENTORY_SORT,
    INVENTORY_SORT_ORDERS,
    buildCategoryCascaderOptions,
    getCategoryMeta,
    getRoleNamesByVersionDesc,
    getStatusText
  } from '@/config/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'
  import { formatMoney, formatNumber } from '@/utils/inventory'
  import InventoryDialog from './modules/inventory-dialog.vue'
  import MerchQuickPickDialog from './modules/merch-quick-pick-dialog.vue'
  import ValueStatsCard from './modules/value-stats-card.vue'
  import SaleDialog from '@/views/sales/modules/sale-dialog.vue'
  import ArtRefreshMeta from '@/components/core/others/art-refresh-meta/index.vue'
  import { useAutoRefresh } from '@/hooks/core/useAutoRefresh'

  defineOptions({ name: 'Inventory' })

  const store = useInventoryStore()
  const router = useRouter()
  const { hasAuth } = useAuth()
  const isMobile = useMediaQuery('(max-width: 800px)')
  const summary = computed(() => store.inventorySummary)
  /** 库存页的售出按钮：拥有库存售出权限，或拥有销售记录操作权限即可 */
  const canSell = computed(() => hasAuth('inventory:sell') || hasAuth('sales:edit'))

  /* -------------------------------- 搜索与筛选 ------------------------------- */

  const filters = reactive<{
    keyword: string
    ip: string
    role: string
    category: string
    theme: string
    level: StockLevel | ''
  }>({
    keyword: '',
    ip: '',
    role: '',
    category: '',
    theme: '',
    level: ''
  })
  const categoryOptions = computed(() => buildCategoryCascaderOptions(store.categories))

  const roleOptions = computed(() => {
    const currentIp = store.ips.find((ip) => ip.name === filters.ip)
    if (!currentIp) return []
    return getRoleNamesByVersionDesc(store.characters, currentIp.id)
  })

  const filtersExpanded = ref(false)
  const activeFilterCount = computed(
    () =>
      [
        filters.keyword.trim(),
        filters.ip,
        filters.role,
        filters.category,
        filters.theme,
        filters.level
      ].filter(Boolean).length
  )
  const hasActiveFilters = computed(() => activeFilterCount.value > 0)

  const tableEmptyText = computed(() => {
    if (store.merchItems.length === 0) {
      return hasAuth('merch:add')
        ? '还没有周边档案，点击「新增周边」开始记录'
        : '还没有周边档案，请联系管理员新增'
    }
    if (store.inventoryTotal === 0 && !hasActiveFilters.value) {
      return '可出售库存为空，点击「快速入库」添加库存'
    }
    return '没有找到匹配的库存商品'
  })

  const resetFilters = () => {
    filters.keyword = ''
    filters.ip = ''
    filters.role = ''
    filters.category = ''
    filters.theme = ''
    filters.level = ''
  }

  const handleLoadError = (error: unknown) => {
    const code = (error as { code?: number })?.code
    if (code !== 401) {
      ElMessage.error(error instanceof Error ? error.message : '加载库存失败，请稍后重试')
    }
  }

  const currentPage = ref(1)
  const pageSize = ref(10)
  const sortBy = ref<InventorySortField | ''>('category')
  const sortOrder = ref<InventorySortOrder | ''>('desc')
  const tableRef = ref<{ elTableRef?: { clearSelection?: () => void } } | null>(null)
  const selectedRows = ref<InventoryItem[]>([])
  const batchRemoving = ref(false)

  const handleSelectionChange = (rows: InventoryItem[]) => {
    selectedRows.value = rows
  }

  const sortableFields: InventorySortField[] = ['category', 'theme', 'price', 'stock', 'status']

  const handleSortChange = ({
    prop,
    order
  }: {
    prop?: string
    order?: 'ascending' | 'descending' | null
  }) => {
    if (!order || !prop || !sortableFields.includes(prop as InventorySortField)) return
    sortBy.value = prop as InventorySortField
    sortOrder.value = order === 'ascending' ? 'asc' : 'desc'
    if (currentPage.value !== 1) currentPage.value = 1
    else scheduleInventoryReload()
  }

  const buildInventoryQuery = (): InventoryPageQuery => {
    const query: InventoryPageQuery = { current: currentPage.value, size: pageSize.value }
    if (filters.keyword.trim()) query.keyword = filters.keyword.trim()
    if (filters.ip) query.ip = filters.ip
    if (filters.role) query.role = filters.role
    if (filters.category) query.category = filters.category
    if (filters.theme) query.theme = filters.theme
    if (filters.level) query.level = filters.level
    if (sortBy.value && sortOrder.value) {
      query.sortBy = sortBy.value
      query.sortOrder = sortOrder.value
    }
    return query
  }

  const reloadInventory = async () => {
    try {
      await store.fetchItems(buildInventoryQuery())
      if (currentPage.value > 1 && store.items.length === 0) {
        currentPage.value = Math.max(1, Math.ceil(store.inventoryTotal / pageSize.value))
      }
    } catch (error) {
      handleLoadError(error)
    }
  }

  const valueStats = ref<ValueStats>({
    totalValue: 0,
    byIp: [],
    byCategory: [],
    byTheme: [],
    byRole: []
  })
  const loadValueStats = async () => {
    try {
      valueStats.value = await fetchInventoryValueStats()
    } catch {
      // 货值统计失败不影响库存列表展示
    }
  }

  const reloadInventoryData = async () => {
    try {
      await Promise.all([reloadInventory(), loadValueStats(), store.fetchMerchItems()])
    } catch (error) {
      handleLoadError(error)
    }
  }

  const refreshInventoryPage = async () => {
    await Promise.all([reloadInventoryData(), store.fetchDictionaries()])
  }

  const { refreshing, lastUpdatedAt, manualRefresh, markUpdated } =
    useAutoRefresh(refreshInventoryPage)

  /** 外链图片失效时隐藏它，保留品类 emoji 作为兜底封面 */
  const handleImageError = (event: Event) => {
    ;(event.target as HTMLImageElement).style.display = 'none'
  }

  let filterReloadTimer: ReturnType<typeof setTimeout> | undefined

  const scheduleInventoryReload = (delay = 0) => {
    if (filterReloadTimer) clearTimeout(filterReloadTimer)
    filterReloadTimer = setTimeout(() => {
      filterReloadTimer = undefined
      void reloadInventory()
    }, delay)
  }

  watch(
    () => filters.ip,
    () => {
      if (!filters.ip || (filters.role && !roleOptions.value.includes(filters.role))) {
        filters.role = ''
      }
    }
  )

  watch(
    filters,
    () => {
      if (currentPage.value !== 1) currentPage.value = 1
      scheduleInventoryReload(300)
    },
    { deep: true }
  )

  onBeforeUnmount(() => {
    if (filterReloadTimer) clearTimeout(filterReloadTimer)
  })

  watch(pageSize, () => {
    if (currentPage.value !== 1) currentPage.value = 1
    scheduleInventoryReload()
  })

  watch(currentPage, () => scheduleInventoryReload())

  /* -------------------------------- 新增 / 编辑 ------------------------------- */

  const dialogVisible = ref(false)
  const quickVisible = ref(false)
  const dialogMode = ref<'add' | 'edit'>('add')
  const editingItem = ref<InventoryItem | null>(null)

  /** 新增周边档案统一去「周边管理」操作，库存管理只负责当前账号库存 */
  const goAddMerch = () => {
    router.push({ name: 'Merch', query: { action: 'add' } })
  }

  const openEdit = (row: InventoryItem) => {
    dialogMode.value = 'edit'
    editingItem.value = row
    dialogVisible.value = true
  }

  /* ------------------------------- 记录售出 ------------------------------- */

  const saleVisible = ref(false)
  const saleItem = ref<InventoryItem | null>(null)

  const openSale = (row: InventoryItem) => {
    if (row.stock <= 0) {
      ElMessage.warning('当前库存为 0，无法售出')
      return
    }
    saleItem.value = row
    saleVisible.value = true
  }

  const handleSaleSaved = async () => {
    await reloadInventoryData()
  }

  /* ------------------------------- 移除当前库存 ------------------------------ */

  const handleBatchRemove = () => {
    if (selectedRows.value.length === 0 || batchRemoving.value) return
    const rows = [...selectedRows.value]
    ElMessageBox.confirm(
      `将从全店可出售库存中移除所选的 ${rows.length} 款商品（所有账号都会同步变化），周边档案仍会保留在「周边管理」，以后还能重新入库。是否继续？`,
      '批量删除库存',
      {
        confirmButtonText: '确认删除',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
      .then(async () => {
        batchRemoving.value = true
        try {
          const results = await Promise.allSettled(rows.map((row) => store.removeItem(row.id)))
          const okCount = results.filter((item) => item.status === 'fulfilled').length
          tableRef.value?.elTableRef?.clearSelection?.()
          selectedRows.value = []
          await reloadInventoryData()
          if (okCount === rows.length) {
            ElMessage.success(`已从可出售库存移除 ${okCount} 款商品`)
          } else {
            ElMessage.warning(`已删除 ${okCount} 款，${rows.length - okCount} 款删除失败`)
          }
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '批量删除失败，请稍后重试')
          await reloadInventoryData()
        } finally {
          batchRemoving.value = false
        }
      })
      .catch(() => {})
  }

  const handleRemoveStock = (row: InventoryItem) => {
    ElMessageBox.confirm(
      `从全店可出售库存中移除「${row.name}」（${row.sku}）？所有账号都会同步变化，周边档案仍保留在「周边管理」，以后还能重新入库。`,
      '移除库存',
      {
        confirmButtonText: '确认移除',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
      .then(async () => {
        try {
          await store.removeItem(row.id)
          await reloadInventoryData()
          ElMessage.success(`已从可出售库存移除「${row.name}」`)
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '移除失败，请稍后重试')
        }
      })
      .catch(() => {})
  }

  /* --------------------------------- 加载数据 -------------------------------- */

  onMounted(async () => {
    try {
      // 字典只在页面初始化时加载；之后筛选 / 新增只刷新库存列表
      await Promise.all([
        reloadInventory(),
        loadValueStats(),
        store.fetchMerchItems(),
        store.fetchDictionaries()
      ])
      markUpdated()
    } catch (error) {
      handleLoadError(error)
    }
  })
</script>

<style scoped>
  .inventory-page {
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

  .add-btn {
    padding: 0 18px;
    box-shadow: 0 6px 16px color-mix(in srgb, var(--el-color-primary) 24%, transparent);
  }

  .summary-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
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

  .summary-icon.is-orange {
    color: #e8861a;
    background: rgb(255 182 72 / 20%);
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
    overflow: hidden;
    font-size: 22px;
    font-weight: 700;
    line-height: 1.1;
    color: var(--art-gray-900);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .summary-value small {
    font-size: 12px;
    font-weight: 400;
    color: var(--art-gray-400);
  }

  .summary-foot {
    margin: 5px 0 0;
    overflow: hidden;
    font-size: 12px;
    color: var(--art-gray-400);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .summary-card.is-alert .summary-foot {
    color: #e8861a;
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
    flex: 1 1 0;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    min-width: 0;
  }

  .keyword-input {
    flex: 1.4 1 140px;
    width: auto;
    min-width: 120px;
    max-width: 200px;
  }

  .filter-select {
    flex: 1 1 92px;
    width: auto;
    min-width: 88px;
    max-width: 150px;
  }

  .filter-main .el-button {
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

  .table-toolbar-right {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
    justify-content: flex-end;
    min-width: 0;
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

  .table-hint {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .inventory-table {
    --el-table-bg-color: transparent;
    --el-table-tr-bg-color: transparent;
    --el-table-header-bg-color: var(--art-gray-100);
    --el-table-row-hover-bg-color: var(--art-gray-100);
    --el-table-border-color: var(--art-gray-200);

    width: 100%;
  }

  .inventory-table :deep(th.el-table__cell) {
    height: 46px;
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-600);
  }

  .inventory-table :deep(td.el-table__cell) {
    height: 70px;
    font-size: 13px;
    color: var(--art-gray-700);
  }

  .inventory-table :deep(.el-table__inner-wrapper::before) {
    display: none;
  }

  .inventory-table :deep(.el-table) {
    margin-top: 0;
  }

  .goods-cell {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .goods-cover {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    overflow: hidden;
    font-size: 22px;
    border-radius: 13px;
    box-shadow: 0 6px 14px rgb(123 108 246 / 16%);
  }

  .goods-cover img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .goods-info {
    min-width: 0;
  }

  .goods-name {
    overflow: hidden;
    font-size: 14px;
    font-weight: 600;
    color: var(--art-gray-900);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .goods-sku {
    margin-top: 4px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    color: var(--art-gray-400);
    letter-spacing: 0.02em;
  }

  .ip-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .ip-name {
    font-size: 13px;
    font-weight: 500;
    color: var(--art-gray-800);
  }

  .role-name {
    overflow: hidden;
    font-size: 12px;
    color: var(--art-gray-400);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .category-pill {
    display: inline-flex;
    align-items: center;
    height: 24px;
    padding: 0 9px;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
    border-radius: 999px;
  }

  .price-text {
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .stock-num {
    font-size: 16px;
    font-weight: 700;
    color: var(--art-gray-900);
  }

  .stock-unit {
    margin-left: 4px;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .status-badge {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    font-size: 12px;
    color: #20a779;
  }

  .status-badge i {
    width: 7px;
    height: 7px;
    background: currentcolor;
    border-radius: 50%;
    box-shadow: 0 0 0 3px color-mix(in srgb, currentcolor 16%, transparent);
  }

  .status-badge.is-off {
    color: var(--art-gray-400);
  }

  @media (width <= 1100px) {
    .summary-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (width <= 800px) {
    .inventory-page {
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

    .value-stats-grid {
      grid-template-columns: 1fr;
      gap: 14px;
    }

    .value-stat-list {
      max-height: 220px;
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

    .filter-main .el-button {
      grid-column: 1 / -1;
      width: 100%;
      margin-left: 0;
    }

    .filter-tip {
      display: none;
    }

    .table-card {
      padding: 14px 12px 12px;
    }

    .table-hint {
      display: none;
    }

    .mobile-inventory-list {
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

    .mobile-card-head .status-badge {
      flex: none;
      font-size: 11px;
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

    .mobile-role {
      overflow: hidden;
      font-size: 11px;
      color: var(--art-gray-500);
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .mobile-tags .mobile-theme {
      margin-left: 0;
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

    .mobile-stats strong.is-zero {
      color: #e8861a;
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

  .series-name {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    color: var(--art-gray-600);
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: middle;
  }

  .mobile-series {
    display: inline-flex;
    align-items: center;
    padding: 1px 7px;
    font-size: 11px;
    color: var(--art-gray-500);
    background: var(--art-gray-100);
    border-radius: 999px;
  }

  .theme-inline-tag,
  .mobile-theme {
    display: inline-flex;
    align-items: center;
    padding: 1px 7px;
    margin-left: 6px;
    font-size: 11px;
    color: #8a6a2f;
    background: #fbf3df;
    border-radius: 999px;
  }
</style>
