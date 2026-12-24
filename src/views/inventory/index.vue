<!-- 库存管理：二次元周边库存台账（第一版：查询 / 新增 / 编辑 / 删除） -->
<template>
  <div class="inventory-page">
    <header class="page-heading">
      <div>
        <h2 class="page-title">库存管理</h2>
        <p class="page-subtitle">二次元周边库存台账 · 每一件谷子的库存、库位与补货预警都一眼看清</p>
      </div>
      <div class="heading-actions">
        <ElButton :icon="Plus" @click="openAdd">新增周边</ElButton>
        <ElButton type="primary" :icon="Download" class="add-btn" @click="quickVisible = true">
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
          <p class="summary-foot">分布在 {{ INVENTORY_LOCATIONS.length }} 个库位</p>
        </div>
      </div>

      <div class="art-card summary-card">
        <div class="summary-icon is-green">
          <ElIcon><Coin /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">库存货值</p>
          <p class="summary-value">{{ formatMoney(summary.totalValue) }}</p>
          <p class="summary-foot">按当前参考售价估算</p>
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

    <!-- 搜索筛选 -->
    <div class="art-card filter-card">
      <div class="filter-main">
        <ElInput
          v-model="filters.keyword"
          class="keyword-input"
          clearable
          placeholder="搜索商品名称 / IP / 角色"
          :prefix-icon="Search"
        />
        <ElSelect v-model="filters.ip" class="filter-select" clearable placeholder="全部 IP">
          <ElOption v-for="ip in store.ips" :key="ip.id" :label="ip.name" :value="ip.name" />
        </ElSelect>
        <ElSelect v-model="filters.category" class="filter-select" clearable placeholder="全部品类">
          <ElOption
            v-for="item in store.categories"
            :key="item.id"
            :label="item.name"
            :value="item.name"
          />
        </ElSelect>
        <ElSelect
          v-model="filters.series"
          class="filter-select"
          clearable
          filterable
          placeholder="全部系列"
        >
          <ElOption
            v-for="item in store.series"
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
      <span class="filter-tip">库存状态：在售且库存为 0 为「已售罄」，其余在售为「库存正常」</span>
    </div>

    <!-- 库存列表 -->
    <div v-loading="store.loading" class="art-card table-card">
      <div class="table-toolbar">
        <div class="table-caption">
          <span>库存列表</span>
          <span class="count-badge">{{ filteredItems.length }}</span>
        </div>
        <span class="table-hint">数据保存在服务器 SQLite 中，多人访问看到的是同一份库存</span>
      </div>

      <ElTable ref="tableRef" :data="pagedItems" row-key="id" border class="inventory-table">
        <ElTableColumn resizable label="商品" :width="columnWidths.goods">
          <template #default="{ row }">
            <div class="goods-cell">
              <div
                class="goods-cover"
                :style="{ background: getCategoryMeta(row.category).gradient }"
              >
                <span>{{ getCategoryMeta(row.category).emoji }}</span>
                <img
                  v-if="row.imageUrl"
                  :key="row.imageUrl"
                  :src="row.imageUrl"
                  :alt="row.name"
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

        <ElTableColumn resizable label="IP / 角色" :width="columnWidths.roles">
          <template #default="{ row }">
            <div class="ip-cell">
              <span class="ip-name">{{ row.ip }}</span>
              <span class="role-name" :title="row.role">{{ row.role || '—' }}</span>
            </div>
          </template>
        </ElTableColumn>

        <ElTableColumn resizable label="品类" width="114">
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

        <ElTableColumn resizable label="售价" width="76" align="right">
          <template #default="{ row }">
            <span class="price-text">{{ formatMoney(row.price) }}</span>
          </template>
        </ElTableColumn>

        <ElTableColumn resizable label="库存" width="84">
          <template #default="{ row }">
            <span class="stock-num">{{ row.stock }}</span>
            <span class="stock-unit">件</span>
          </template>
        </ElTableColumn>

        <ElTableColumn resizable label="库位" width="82">
          <template #default="{ row }">
            <span class="location-pill" :title="getLocationName(row.location)">
              {{ row.location }}
            </span>
          </template>
        </ElTableColumn>

        <ElTableColumn resizable label="状态" width="82">
          <template #default="{ row }">
            <span class="status-badge" :class="{ 'is-off': row.status === 'off_shelf' }">
              <i></i>{{ getStatusText(row.status) }}
            </span>
          </template>
        </ElTableColumn>

        <ElTableColumn resizable label="操作" min-width="106" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" size="small" @click="openEdit(row)">编辑</ElButton>
            <ElButton link type="danger" size="small" @click="handleDelete(row)">删除</ElButton>
          </template>
        </ElTableColumn>

        <template #empty>
          <ElEmpty description="没有找到匹配的库存商品" :image-size="96" />
        </template>
      </ElTable>

      <div class="table-pagination">
        <ElPagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          background
          layout="total, sizes, prev, pager, next, jumper"
          :page-sizes="[8, 12, 20, 50]"
          :total="filteredItems.length"
        />
      </div>
    </div>

    <InventoryDialog v-model="dialogVisible" :mode="dialogMode" :item="editingItem" />
    <InventoryQuickAdd v-model="quickVisible" @create="openAdd" />
  </div>
</template>

<script setup lang="ts">
  import { Search, Plus, Download, Goods, Box, Coin, Warning } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { InventoryItem, MerchCategory, StockLevel } from '@/types/inventory'
  import {
    INVENTORY_LOCATIONS,
    getCategoryMeta,
    getLocationName,
    getStatusText,
    getStockLevel
  } from '@/config/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { formatMoney, formatNumber } from '@/utils/inventory'
  import InventoryDialog from './modules/inventory-dialog.vue'
  import InventoryQuickAdd from './modules/inventory-quick-add.vue'

  defineOptions({ name: 'Inventory' })

  const store = useInventoryStore()
  const summary = computed(() => store.summary)

  /* -------------------------------- 搜索与筛选 ------------------------------- */

  const filters = reactive<{
    keyword: string
    ip: string
    category: MerchCategory | ''
    series: string
    level: StockLevel | ''
  }>({
    keyword: '',
    ip: '',
    category: '',
    series: '',
    level: ''
  })

  const filteredItems = computed(() => {
    const keyword = filters.keyword.trim().toLowerCase()
    return store.items.filter((item) => {
      if (keyword) {
        const haystack =
          `${item.name} ${item.sku} ${item.ip} ${item.role} ${item.note}`.toLowerCase()
        if (!haystack.includes(keyword)) return false
      }
      if (filters.ip && item.ip !== filters.ip) return false
      if (filters.category && item.category !== filters.category) return false
      if (filters.series && item.series !== filters.series) return false
      if (filters.level && getStockLevel(item) !== filters.level) return false
      return true
    })
  })

  const resetFilters = () => {
    filters.keyword = ''
    filters.ip = ''
    filters.category = ''
    filters.series = ''
    filters.level = ''
  }

  const handleLoadError = (error: unknown) => {
    const code = (error as { code?: number })?.code
    if (code !== 401) {
      ElMessage.error(error instanceof Error ? error.message : '加载库存失败，请稍后重试')
    }
  }

  const reloadInventory = async () => {
    try {
      await store.fetchItems()
    } catch (error) {
      handleLoadError(error)
    }
  }

  /** 外链图片失效时隐藏它，保留品类 emoji 作为兜底封面 */
  const handleImageError = (event: Event) => {
    ;(event.target as HTMLImageElement).style.display = 'none'
  }

  /* --------------------------------- 分页 ---------------------------------- */

  const currentPage = ref(1)
  const pageSize = ref(8)

  const pagedItems = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value
    return filteredItems.value.slice(start, start + pageSize.value)
  })

  const tableRef = ref<{ $el?: HTMLElement }>()
  const columnWidths = reactive({ goods: 370, roles: 191 })
  const FIXED_COLUMN_WIDTH = 544
  let tableResizeObserver: ResizeObserver | undefined

  /** 把剩余宽度固定分给「商品 / IP 角色」；操作列用 min-width 吸收缩小后的空隙，避免右侧留白 */
  const fitColumnWidths = () => {
    const width = tableRef.value?.$el?.clientWidth
    if (!width) return
    const flexibleWidth = width - FIXED_COLUMN_WIDTH
    if (flexibleWidth < 380) {
      columnWidths.goods = 250
      columnWidths.roles = 130
      return
    }
    columnWidths.roles = Math.max(130, Math.round(flexibleWidth * 0.34))
    columnWidths.goods = Math.max(250, flexibleWidth - columnWidths.roles)
  }

  onMounted(() => {
    nextTick(() => {
      fitColumnWidths()
      const el = tableRef.value?.$el
      if (el) {
        tableResizeObserver = new ResizeObserver(fitColumnWidths)
        tableResizeObserver.observe(el)
      }
    })
  })

  let filterReloadTimer: ReturnType<typeof setTimeout> | undefined

  watch(
    filters,
    () => {
      currentPage.value = 1
      // 筛选条件变化后重新拉取列表；输入关键词用短暂防抖，避免每个字符都请求一次
      if (filterReloadTimer) clearTimeout(filterReloadTimer)
      filterReloadTimer = setTimeout(() => void reloadInventory(), 300)
    },
    { deep: true }
  )

  onBeforeUnmount(() => {
    if (filterReloadTimer) clearTimeout(filterReloadTimer)
    tableResizeObserver?.disconnect()
  })

  watch(pageSize, () => {
    currentPage.value = 1
  })

  watch(
    () => filteredItems.value.length,
    () => {
      const maxPage = Math.max(1, Math.ceil(filteredItems.value.length / pageSize.value))
      if (currentPage.value > maxPage) currentPage.value = maxPage
    }
  )

  /* -------------------------------- 新增 / 编辑 ------------------------------- */

  const dialogVisible = ref(false)
  const quickVisible = ref(false)
  const dialogMode = ref<'add' | 'edit'>('add')
  const editingItem = ref<InventoryItem | null>(null)

  const openAdd = () => {
    dialogMode.value = 'add'
    editingItem.value = null
    dialogVisible.value = true
  }

  const openEdit = (row: InventoryItem) => {
    dialogMode.value = 'edit'
    editingItem.value = row
    dialogVisible.value = true
  }

  /* --------------------------------- 删除 ---------------------------------- */

  const handleDelete = (row: InventoryItem) => {
    ElMessageBox.confirm(
      `删除后将无法在库存列表中找回「${row.name}」（${row.sku}），确定删除吗？`,
      '删除商品',
      {
        confirmButtonText: '确认删除',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
      .then(async () => {
        try {
          await store.removeItem(row.id)
          ElMessage.success(`「${row.name}」已删除`)
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '删除失败，请稍后重试')
        }
      })
      .catch(() => {})
  }

  /* --------------------------------- 加载数据 -------------------------------- */

  onMounted(async () => {
    try {
      // 字典只在页面初始化时加载；之后筛选 / 新增只刷新库存列表
      await Promise.all([store.fetchItems(), store.fetchDictionaries(), store.fetchCharacters()])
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
  }

  .add-btn {
    height: 38px;
    padding: 0 18px;
    border-radius: 10px;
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

  .filter-card {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 16px;
    align-items: center;
    justify-content: space-between;
    padding: 14px 18px;
  }

  .filter-main {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
  }

  .keyword-input {
    width: 260px;
  }

  .filter-select {
    width: 146px;
  }

  .filter-tip {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .table-card {
    padding: 18px 20px 16px;
  }

  .table-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .table-caption {
    display: flex;
    gap: 8px;
    align-items: center;
    font-size: 16px;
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
    object-fit: cover;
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

  .location-pill {
    display: inline-flex;
    align-items: center;
    height: 24px;
    padding: 0 8px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    color: var(--art-gray-600);
    background: var(--art-gray-100);
    border: 1px solid var(--art-gray-200);
    border-radius: 7px;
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

  .table-pagination {
    display: flex;
    justify-content: flex-end;
    padding-top: 16px;
  }

  @media (width <= 1100px) {
    .summary-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (width <= 760px) {
    .summary-grid {
      grid-template-columns: 1fr;
    }

    .keyword-input {
      width: 100%;
    }

    .filter-select {
      flex: 1 1 140px;
      width: auto;
    }

    .table-pagination {
      justify-content: flex-start;
      overflow-x: auto;
    }
  }
</style>
