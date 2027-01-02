<!-- 销售记录：记录售出、收入汇总与撤销恢复库存 -->
<template>
  <div class="sales-page">
    <header class="page-heading">
      <div>
        <h2 class="page-title">销售记录</h2>
        <p class="page-subtitle"
          >全店共享销售记录 · 每笔售出自动扣减可出售库存并计入收入，撤销后自动恢复库存</p
        >
      </div>
      <div class="heading-actions">
        <ArtRefreshMeta
          :updated-at="lastUpdatedAt"
          :loading="refreshing"
          @refresh="manualRefresh"
        />
        <ElButton v-if="hasAuth('sales:edit')" type="primary" :icon="Plus" @click="openSaleDialog">
          记录售出
        </ElButton>
      </div>
    </header>

    <section class="summary-grid">
      <div class="art-card summary-card">
        <div class="summary-icon is-green">
          <ElIcon><Money /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">累计收入</p>
          <p class="summary-value">{{ formatMoney(stats?.totalRevenue ?? 0) }}</p>
          <p class="summary-foot">
            累计售出 {{ stats?.totalQuantity ?? 0 }} 件 · {{ stats?.totalRecords ?? 0 }} 笔
          </p>
        </div>
      </div>

      <div class="art-card summary-card">
        <div class="summary-icon is-profit">
          <ElIcon><Wallet /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">累计利润</p>
          <p class="summary-value">{{ formatMoney(stats?.totalProfit ?? 0) }}</p>
          <p class="summary-foot">成本合计 {{ formatMoney(stats?.totalCost ?? 0) }}</p>
        </div>
      </div>

      <div class="art-card summary-card">
        <div class="summary-icon is-blue">
          <ElIcon><TrendCharts /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">本月收入</p>
          <p class="summary-value">{{ formatMoney(stats?.monthRevenue ?? 0) }}</p>
          <p class="summary-foot">
            本月 {{ stats?.monthRecords ?? 0 }} 笔 · {{ stats?.monthQuantity ?? 0 }} 件
          </p>
        </div>
      </div>

      <div class="art-card summary-card">
        <div class="summary-icon is-teal">
          <ElIcon><Histogram /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">本月利润</p>
          <p class="summary-value">{{ formatMoney(stats?.monthProfit ?? 0) }}</p>
          <p class="summary-foot">本月成本 {{ formatMoney(stats?.monthCost ?? 0) }}</p>
        </div>
      </div>

      <div class="art-card summary-card">
        <div class="summary-icon is-orange">
          <ElIcon><Coin /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">今日收入</p>
          <p class="summary-value">{{ formatMoney(stats?.todayRevenue ?? 0) }}</p>
          <p class="summary-foot">
            今日利润 {{ formatMoney(stats?.todayProfit ?? 0) }} · {{ stats?.todayRecords ?? 0 }} 笔
          </p>
        </div>
      </div>

      <div class="art-card summary-card">
        <div class="summary-icon is-purple">
          <ElIcon><DataLine /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">当前筛选成交额</p>
          <p class="summary-value">{{ formatMoney(summary.totalAmount) }}</p>
          <p class="summary-foot">
            成本 {{ formatMoney(summary.totalCost) }} · 利润 {{ formatMoney(summary.totalProfit) }}
          </p>
        </div>
      </div>
    </section>

    <div class="art-card sticky-panel">
      <div class="filter-card">
        <div class="filter-main">
          <ElInput
            v-model="filters.keyword"
            class="keyword-input"
            clearable
            placeholder="搜索商品名称 / SKU / 角色 / 品类 / 主题"
            :prefix-icon="Search"
          />
          <ElSelect
            v-model="filters.channel"
            class="filter-select"
            clearable
            placeholder="全部渠道"
          >
            <ElOption
              v-for="channel in channelOptions"
              :key="channel"
              :label="channel"
              :value="channel"
            />
          </ElSelect>
          <ElDatePicker
            v-model="dateRange"
            class="date-range"
            type="daterange"
            value-format="YYYY-MM-DD"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
          />
          <ElButton @click="resetFilters">重置筛选</ElButton>
        </div>
        <span class="filter-tip">收入按成交价 × 数量统计，售出时间默认当前时间</span>
      </div>
    </div>

    <div class="art-card table-card">
      <div class="table-toolbar">
        <div class="table-caption">
          <span>售出明细</span>
          <span class="count-badge">{{ total }}</span>
        </div>
        <span class="table-hint">撤销售出后会自动恢复库存并冲减收入统计</span>
      </div>

      <div v-if="isMobile" class="mobile-sales">
        <div v-if="items.length" class="mobile-sales-list">
          <article v-for="row in items" :key="row.id" class="mobile-sale-card">
            <div class="mobile-sale-head">
              <div class="goods-cover">
                <span>{{ getCategoryMeta(row.category).emoji }}</span>
                <img
                  v-if="row.imageUrl"
                  :key="row.imageUrl"
                  :src="row.imageUrl"
                  :alt="row.itemName"
                  data-preview-image
                  loading="lazy"
                  @error="handleImageError"
                />
              </div>
              <div class="mobile-sale-title">
                <div class="goods-name" :title="row.itemName">{{ row.itemName }}</div>
                <div class="goods-sku"
                  >{{ row.sku }} · {{ row.ip
                  }}<template v-if="row.role"> · {{ row.role }}</template></div
                >
              </div>
              <div class="mobile-sale-total">
                <strong>{{ formatMoney(row.totalAmount) }}</strong>
                <small>实收</small>
              </div>
            </div>

            <div class="mobile-sale-tags">
              <span
                class="category-pill"
                :style="{
                  color: getCategoryMeta(row.category).color,
                  backgroundColor: getCategoryMeta(row.category).color + '1a'
                }"
              >
                {{ row.category }}
              </span>
              <span class="mobile-sale-qty"
                >{{ row.quantity }} 件 × {{ formatMoney(row.unitPrice) }}</span
              >
            </div>

            <div class="mobile-sale-grid">
              <div>
                <small>成本</small>
                <span>{{ formatMoney(row.costAmount ?? 0) }}</span>
              </div>
              <div>
                <small>利润</small>
                <span class="profit-text" :class="{ 'is-loss': (row.profit ?? 0) < 0 }">
                  {{ formatMoney(row.profit ?? 0) }}
                </span>
              </div>
              <div>
                <small>渠道 / 买家</small>
                <span
                  >{{ row.channel || '—'
                  }}<template v-if="row.buyer"> · {{ row.buyer }}</template></span
                >
              </div>
              <div>
                <small>销售人 / 售出时间</small>
                <span>{{ row.sellerName || '—' }} · {{ formatDateTime(row.soldAt) }}</span>
              </div>
            </div>

            <div v-if="hasAuth('sales:edit')" class="mobile-sale-actions">
              <ElButton size="small" plain type="danger" @click="handleUndo(row)"
                >撤销售出</ElButton
              >
            </div>
          </article>
        </div>
        <ElEmpty v-else :image-size="80" description="还没有售出记录" />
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
        :data="items"
        row-key="id"
        class="sales-table"
        :loading="loading"
        :show-table-header="false"
        sticky-header
        :pagination-options="{ align: 'right' }"
        :border="false"
        :stripe="false"
        :pagination="{ current: currentPage, size: pageSize, total }"
        empty-text="还没有售出记录"
        @pagination:current-change="currentPage = $event"
        @pagination:size-change="pageSize = $event"
      >
        <ElTableColumn label="商品" min-width="260">
          <template #default="{ row }">
            <div class="goods-cell">
              <div class="goods-cover">
                <span>{{ getCategoryMeta(row.category).emoji }}</span>
                <img
                  v-if="row.imageUrl"
                  :key="row.imageUrl"
                  :src="row.imageUrl"
                  :alt="row.itemName"
                  data-preview-image
                  loading="lazy"
                  @error="handleImageError"
                />
              </div>
              <div class="goods-info">
                <div class="goods-name" :title="row.itemName">{{ row.itemName }}</div>
                <div class="goods-sku">{{ row.sku }}</div>
              </div>
            </div>
          </template>
        </ElTableColumn>

        <ElTableColumn label="IP / 角色" min-width="120">
          <template #default="{ row }">
            <div class="ip-cell">
              <span class="ip-name">{{ row.ip }}</span>
              <span class="role-name" :title="row.role">{{ row.role || '—' }}</span>
            </div>
          </template>
        </ElTableColumn>

        <ElTableColumn label="品类" min-width="130">
          <template #default="{ row }">
            <div class="category-cell">
              <span
                class="category-pill"
                :style="{
                  color: getCategoryMeta(row.category).color,
                  backgroundColor: getCategoryMeta(row.category).color + '1a'
                }"
              >
                {{ row.category }}
              </span>
            </div>
          </template>
        </ElTableColumn>

        <ElTableColumn label="数量" width="80" align="right">
          <template #default="{ row }">
            <span class="qty-text">×{{ row.quantity }}</span>
          </template>
        </ElTableColumn>

        <ElTableColumn label="成交单价" width="112" align="right">
          <template #default="{ row }">
            <span class="unit-price">{{ formatMoney(row.unitPrice) }}</span>
          </template>
        </ElTableColumn>

        <ElTableColumn label="实收金额" width="120" align="right">
          <template #default="{ row }">
            <span class="total-amount">{{ formatMoney(row.totalAmount) }}</span>
          </template>
        </ElTableColumn>

        <ElTableColumn label="成本 / 利润" width="140" align="right">
          <template #default="{ row }">
            <div class="profit-cell">
              <span class="cost-text">成本 {{ formatMoney(row.costAmount ?? 0) }}</span>
              <span class="profit-text" :class="{ 'is-loss': (row.profit ?? 0) < 0 }">
                利润 {{ formatMoney(row.profit ?? 0) }}
              </span>
            </div>
          </template>
        </ElTableColumn>

        <ElTableColumn label="渠道 / 买家" min-width="130">
          <template #default="{ row }">
            <div class="channel-cell">
              <span class="channel-name">{{ row.channel || '—' }}</span>
              <span class="buyer-name" :title="row.buyer">{{ row.buyer || '' }}</span>
            </div>
          </template>
        </ElTableColumn>

        <ElTableColumn label="销售人" min-width="120">
          <template #default="{ row }">
            <div class="seller-cell">
              <span class="seller-name">{{ row.sellerName || '—' }}</span>
              <span class="seller-username">@{{ row.sellerUsername || 'unknown' }}</span>
            </div>
          </template>
        </ElTableColumn>

        <ElTableColumn label="售出时间" width="160">
          <template #default="{ row }">
            <span class="sold-time">{{ formatDateTime(row.soldAt) }}</span>
          </template>
        </ElTableColumn>

        <ElTableColumn v-if="hasAuth('sales:edit')" label="操作" width="90" fixed="right">
          <template #default="{ row }">
            <ElButton link type="danger" size="small" @click="handleUndo(row)">撤销</ElButton>
          </template>
        </ElTableColumn>
      </ArtTable>
    </div>

    <SaleDialog v-model="saleVisible" :items="saleableItems" @saved="handleSaleSaved" />
  </div>
</template>

<script setup lang="ts">
  import {
    Coin,
    DataLine,
    Histogram,
    Money,
    Plus,
    Search,
    TrendCharts,
    Wallet
  } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { useMediaQuery } from '@vueuse/core'
  import type { SalesPageResult, SalesStats, SaleRecord } from '@/types/sales'
  import { getCategoryMeta } from '@/config/inventory'
  import { SALE_CHANNELS } from '@/config/sales'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'
  import { formatDateTime, formatMoney } from '@/utils/inventory'
  import { fetchSalesPage, fetchSalesStats, deleteSale } from '@/api/sales'
  import SaleDialog from './modules/sale-dialog.vue'
  import ArtRefreshMeta from '@/components/core/others/art-refresh-meta/index.vue'
  import { useAutoRefresh } from '@/hooks/core/useAutoRefresh'

  defineOptions({ name: 'Sales' })

  const store = useInventoryStore()
  const { hasAuth } = useAuth()
  const isMobile = useMediaQuery('(max-width: 800px)')

  const stats = ref<SalesStats | null>(null)
  const items = ref<SaleRecord[]>([])
  const total = ref(0)
  const currentPage = ref(1)
  const pageSize = ref(10)
  const loading = ref(false)
  const summary = reactive({
    totalRecords: 0,
    totalQuantity: 0,
    totalAmount: 0,
    totalCost: 0,
    totalProfit: 0,
    avgAmount: 0
  })

  const filters = reactive({
    keyword: '',
    channel: ''
  })
  const dateRange = ref<[string, string] | []>([])

  const channelOptions = computed(() => {
    const channels: string[] = [...SALE_CHANNELS]
    for (const row of items.value) {
      if (row.channel && !channels.includes(row.channel)) channels.push(row.channel)
    }
    return channels
  })

  const saleableItems = computed(() => store.merchItems.filter((item) => item.stock > 0))

  const handleLoadError = (error: unknown) => {
    const code = (error as { code?: number })?.code
    if (code !== 401) {
      ElMessage.error(error instanceof Error ? error.message : '加载销售记录失败，请稍后重试')
    }
  }

  const loadStats = async () => {
    try {
      stats.value = await fetchSalesStats()
    } catch (error) {
      handleLoadError(error)
    }
  }

  const loadSales = async () => {
    loading.value = true
    try {
      const result: SalesPageResult = await fetchSalesPage({
        current: currentPage.value,
        size: pageSize.value,
        keyword: filters.keyword.trim() || undefined,
        channel: filters.channel || undefined,
        startDate: dateRange.value?.[0] || undefined,
        endDate: dateRange.value?.[1] || undefined
      })
      items.value = result.items
      total.value = result.total
      Object.assign(summary, result.summary)
      if (currentPage.value > 1 && result.items.length === 0) {
        currentPage.value = Math.max(1, Math.ceil(result.total / pageSize.value))
      }
    } catch (error) {
      handleLoadError(error)
    } finally {
      loading.value = false
    }
  }

  const refreshSalesPage = async () => {
    await Promise.all([loadStats(), loadSales(), store.fetchMerchItems()])
  }

  const { refreshing, lastUpdatedAt, manualRefresh, markUpdated } = useAutoRefresh(refreshSalesPage)

  let filterTimer: ReturnType<typeof setTimeout> | undefined
  const scheduleLoad = (delay = 0) => {
    if (filterTimer) clearTimeout(filterTimer)
    filterTimer = setTimeout(() => {
      filterTimer = undefined
      void loadSales()
    }, delay)
  }

  watch(
    [filters, dateRange],
    () => {
      if (currentPage.value !== 1) currentPage.value = 1
      scheduleLoad(300)
    },
    { deep: true }
  )

  watch(pageSize, () => {
    if (currentPage.value !== 1) currentPage.value = 1
    scheduleLoad()
  })

  watch(currentPage, () => scheduleLoad())

  onBeforeUnmount(() => {
    if (filterTimer) clearTimeout(filterTimer)
  })

  const resetFilters = () => {
    filters.keyword = ''
    filters.channel = ''
    dateRange.value = []
  }

  const handleImageError = (event: Event) => {
    ;(event.target as HTMLImageElement).style.display = 'none'
  }

  /* -------------------------------- 记录售出 ------------------------------- */

  const saleVisible = ref(false)

  const openSaleDialog = () => {
    if (saleableItems.value.length === 0) {
      ElMessage.warning('当前没有可售库存，请先在库存管理中入库')
      return
    }
    saleVisible.value = true
  }

  const handleSaleSaved = async () => {
    await Promise.all([loadSales(), loadStats(), store.fetchMerchItems()])
  }

  const handleUndo = (row: SaleRecord) => {
    ElMessageBox.confirm(
      `撤销「${row.itemName}」的售出记录（${row.quantity} 件，实收 ${formatMoney(row.totalAmount)}）？撤销后会自动恢复库存并冲减收入。`,
      '撤销售出',
      {
        confirmButtonText: '确认撤销',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
      .then(async () => {
        try {
          await deleteSale(row.id)
          await Promise.all([loadSales(), loadStats(), store.fetchMerchItems()])
          ElMessage.success('已撤销售出并恢复库存')
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '撤销售出失败，请稍后重试')
        }
      })
      .catch(() => {})
  }

  onMounted(async () => {
    try {
      await Promise.all([loadStats(), loadSales(), store.fetchMerchItems()])
      markUpdated()
    } catch (error) {
      handleLoadError(error)
    }
  })
</script>

<style scoped>
  .sales-page {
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

  .summary-icon.is-profit {
    color: #0f9b74;
    background: rgb(24 163 120 / 14%);
  }

  .summary-icon.is-teal {
    color: #128a8a;
    background: rgb(18 138 138 / 14%);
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

  .summary-foot {
    margin: 5px 4px 0 0;
    overflow: hidden;
    font-size: 12px;
    color: var(--art-gray-400);
    text-overflow: ellipsis;
    white-space: nowrap;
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
    width: 280px;
  }

  .filter-select {
    width: 140px;
  }

  .filter-main :deep(.date-range) {
    flex: none;
    width: 280px !important;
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
    gap: 8px 12px;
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

  .sales-table {
    --el-table-bg-color: transparent;
    --el-table-tr-bg-color: transparent;
    --el-table-header-bg-color: var(--art-gray-100);
    --el-table-row-hover-bg-color: var(--art-gray-100);
    --el-table-border-color: var(--art-gray-200);

    width: 100%;
  }

  .sales-table :deep(th.el-table__cell) {
    height: 46px;
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-600);
  }

  .sales-table :deep(td.el-table__cell) {
    height: 68px;
    font-size: 13px;
    color: var(--art-gray-700);
  }

  .sales-table :deep(.el-table__inner-wrapper::before) {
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
    border: 1px solid var(--art-gray-200);
    border-radius: 12px;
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

  .category-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: flex-start;
    min-width: 0;
  }

  .category-pill {
    display: inline-flex;
    align-items: center;
    height: 22px;
    padding: 0 8px;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
    border-radius: 999px;
  }

  .series-name {
    max-width: 100%;
    overflow: hidden;
    font-size: 12px;
    color: var(--art-gray-400);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .qty-text {
    font-weight: 600;
    color: var(--art-gray-700);
  }

  .unit-price {
    color: var(--art-gray-600);
  }

  .total-amount {
    font-size: 14px;
    font-weight: 700;
    color: #18a378;
  }

  .profit-cell {
    display: flex;
    flex-direction: column;
    gap: 3px;
    align-items: flex-end;
  }

  .cost-text {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .profit-text {
    font-size: 13px;
    font-weight: 700;
    color: #18a378;
  }

  .profit-text.is-loss {
    color: #e56060;
  }

  .channel-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .channel-name {
    font-size: 13px;
    font-weight: 500;
    color: var(--art-gray-800);
  }

  .buyer-name {
    overflow: hidden;
    font-size: 12px;
    color: var(--art-gray-400);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sold-time {
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .seller-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 100px;
  }

  .seller-name {
    font-size: 13px;
    font-weight: 500;
    color: var(--art-gray-800);
  }

  .seller-username {
    font-size: 11px;
    color: var(--art-gray-400);
  }

  @media (width <= 1100px) {
    .summary-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (width <= 800px) {
    .sales-page {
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
      padding: 12px;
    }

    .filter-main {
      gap: 8px;
    }

    .keyword-input {
      flex: 1 1 100%;
      width: 100% !important;
    }

    .filter-main :deep(.date-range) {
      flex: 1 1 100%;
      width: 100% !important;
    }

    .filter-select {
      flex: 1 1 100%;
      width: 100% !important;
    }

    .filter-main .el-button {
      flex: 1 1 100%;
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

    .mobile-sales-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mobile-sale-card {
      padding: 12px;
      background: var(--default-box-color);
      border: 1px solid var(--art-gray-200);
      border-radius: 12px;
    }

    .mobile-sale-head {
      display: flex;
      gap: 10px;
      align-items: flex-start;
    }

    .mobile-sale-head .goods-cover {
      width: 46px;
      height: 46px;
    }

    .mobile-sale-title {
      flex: 1;
      min-width: 0;
    }

    .mobile-sale-title .goods-name {
      display: -webkit-box;
      font-size: 13px;
      line-height: 1.35;
      white-space: normal;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }

    .mobile-sale-title .goods-sku {
      font-size: 11px;
      white-space: normal;
    }

    .mobile-sale-total {
      flex: none;
      text-align: right;
    }

    .mobile-sale-total strong {
      display: block;
      font-size: 15px;
      font-weight: 700;
      color: #18a378;
    }

    .mobile-sale-total small {
      font-size: 10px;
      color: var(--art-gray-400);
    }

    .mobile-sale-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
      margin-top: 10px;
    }

    .mobile-series {
      padding: 2px 7px;
      font-size: 11px;
      color: var(--art-gray-500);
      background: var(--art-gray-100);
      border-radius: 999px;
    }

    .mobile-sale-qty {
      margin-left: auto;
      font-size: 12px;
      font-weight: 600;
      color: var(--art-gray-700);
    }

    .mobile-sale-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 12px;
      padding: 10px;
      margin-top: 10px;
      background: var(--art-gray-50);
      border-radius: 10px;
    }

    .mobile-sale-grid div {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }

    .mobile-sale-grid small {
      font-size: 10px;
      color: var(--art-gray-400);
    }

    .mobile-sale-grid span {
      overflow: hidden;
      font-size: 12px;
      color: var(--art-gray-700);
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .mobile-sale-grid .profit-text {
      font-weight: 700;
      color: #18a378;
    }

    .mobile-sale-grid .profit-text.is-loss {
      color: #e56060;
    }

    .mobile-sale-actions {
      display: flex;
      justify-content: flex-end;
      margin-top: 10px;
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
</style>
