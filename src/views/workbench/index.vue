<!-- 工作台：库存概览 + 收入统计 + 最近新增 / 最近售出 -->
<template>
  <div v-loading="loading" class="workbench-page">
    <header class="page-heading">
      <div>
        <h2 class="page-title">工作台</h2>
        <p class="page-subtitle">全店可出售库存、我的库存与售出收入一目了然</p>
      </div>
      <div class="heading-actions">
        <ArtRefreshMeta
          :updated-at="lastUpdatedAt"
          :loading="refreshing"
          @refresh="manualRefresh"
        />
        <ElButton v-if="hasAuth('merch:add')" :icon="Plus" @click="goAddMerch">新增周边</ElButton>
        <ElButton v-if="canSell" type="primary" :icon="Money" @click="openSaleDialog">
          记录售出
        </ElButton>
      </div>
    </header>

    <!-- 核心指标 -->
    <section class="summary-grid">
      <div class="art-card summary-card">
        <div class="summary-icon is-purple">
          <ElIcon><Goods /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">可出售库存</p>
          <p class="summary-value"
            >{{ formatNumber(inventorySummary.totalSku) }}<small> 款</small></p
          >
          <p class="summary-foot">
            在售 {{ inventorySummary.onSaleCount }} 款 · 停售
            {{ inventorySummary.offShelfCount }} 款
          </p>
        </div>
      </div>

      <div class="art-card summary-card">
        <div class="summary-icon is-blue">
          <ElIcon><Box /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">可出售库存件数</p>
          <p class="summary-value"
            >{{ formatNumber(inventorySummary.totalStock) }}<small> 件</small></p
          >
          <p class="summary-foot">库存货值 {{ formatMoney(inventorySummary.totalValue) }}</p>
        </div>
      </div>

      <div v-if="canViewCollection" class="art-card summary-card">
        <div class="summary-icon is-pink">
          <ElIcon><Collection /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">我的库存</p>
          <p class="summary-value"
            >{{ formatNumber(collectionSummary.totalQuantity) }}<small> 件</small></p
          >
          <p class="summary-foot">
            共 {{ formatNumber(collectionSummary.totalSku) }} 款 · 仅自己可见
          </p>
        </div>
      </div>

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
        <div class="summary-icon is-cyan">
          <ElIcon><TrendCharts /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">本月收入</p>
          <p class="summary-value">{{ formatMoney(stats?.monthRevenue ?? 0) }}</p>
          <p class="summary-foot">
            本月利润 {{ formatMoney(stats?.monthProfit ?? 0) }} · {{ stats?.monthRecords ?? 0 }}
            笔
          </p>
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

      <div class="art-card summary-card" :class="{ 'is-alert': inventorySummary.outCount > 0 }">
        <div class="summary-icon is-red">
          <ElIcon><Warning /></ElIcon>
        </div>
        <div class="summary-body">
          <p class="summary-label">售罄商品</p>
          <p class="summary-value"
            >{{ formatNumber(inventorySummary.outCount) }}<small> 款</small></p
          >
          <p class="summary-foot">
            <template v-if="inventorySummary.outCount > 0">在售库存为 0，记得及时补货</template>
            <template v-else>库存充足，安心吃谷</template>
          </p>
        </div>
      </div>
    </section>

    <!-- 收入趋势 + 最近售出 -->
    <section class="insight-grid">
      <div class="art-card chart-card">
        <div class="card-head">
          <div class="card-caption">
            <span class="card-title">近 14 天收入趋势</span>
            <span class="card-sub">按北京时间统计每日成交总额</span>
          </div>
          <span class="chart-total">
            合计
            <strong>{{ formatMoney(trendTotal) }}</strong>
          </span>
        </div>

        <div class="chart-body">
          <div class="chart-y-axis">
            <span>{{ chartMax > 0 ? formatCompactMoney(chartMax) : '¥0' }}</span>
            <span>{{ chartMax > 0 ? formatCompactMoney(chartMax / 2) : '' }}</span>
            <span>¥0</span>
          </div>

          <div class="chart-area">
            <div class="chart-grid">
              <span></span>
              <span></span>
              <span></span>
            </div>

            <div class="chart-bars">
              <div
                v-for="(point, index) in trendPoints"
                :key="point.fullDate"
                class="bar-col"
                :title="`${point.fullDate} · 收入 ${formatMoney(point.amount)} · 售出 ${point.quantity} 件`"
              >
                <div class="bar-slot">
                  <div
                    v-if="point.amount > 0"
                    class="bar"
                    :class="{ 'is-today': index === trendPoints.length - 1 }"
                    :style="{ height: barHeight(point.amount) }"
                  >
                    <span class="bar-value">
                      {{ formatCompactMoney(point.amount) }}
                    </span>
                  </div>
                  <span v-else class="bar-zero"></span>
                </div>
              </div>
            </div>

            <div class="chart-labels">
              <span v-for="point in trendPoints" :key="point.fullDate" class="bar-label">
                {{ point.date }}
              </span>
            </div>

            <div v-if="!trendPoints.some((point) => point.amount > 0)" class="chart-empty">
              暂无售出收入，记录第一笔售出后这里会出现趋势
            </div>
          </div>
        </div>
      </div>

      <div class="art-card recent-sales-card">
        <div class="card-head">
          <div class="card-caption">
            <span class="card-title">最近售出</span>
            <span class="count-badge">{{ stats?.recent?.length ?? 0 }}</span>
          </div>
          <ElButton link type="primary" @click="goSales">
            查看全部
            <ElIcon class="link-icon"><ArrowRight /></ElIcon>
          </ElButton>
        </div>

        <div v-if="stats?.recent?.length" class="recent-sales-list">
          <button
            v-for="row in stats.recent"
            :key="row.id"
            type="button"
            class="recent-sale-item"
            @click="goSales"
          >
            <span class="sale-cover">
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
            </span>
            <span class="sale-info">
              <span class="sale-name" :title="row.itemName">{{ row.itemName }}</span>
              <span class="sale-meta">
                ×{{ row.quantity }} · {{ formatMoney(row.unitPrice) }}
                <template v-if="row.channel"> · {{ row.channel }}</template>
                <template v-if="row.buyer"> · {{ row.buyer }}</template>
                <template v-if="row.sellerName"> · 销售人 {{ row.sellerName }}</template>
              </span>
            </span>
            <span class="sale-right">
              <span class="sale-amount">{{ formatMoney(row.totalAmount) }}</span>
              <span class="sale-time">{{ formatShortTime(row.soldAt) }}</span>
            </span>
          </button>
        </div>
        <ElEmpty v-else :image-size="64" description="暂无售出记录" />
      </div>
    </section>

    <!-- 最近新增商品 -->
    <RecentMerchShowcase :items="recentMerch" :loading="store.merchLoading" @edit="openEdit" />

    <InventoryDialog
      v-model="dialogVisible"
      mode="edit"
      :item="editingItem"
      @saved="handleMerchSaved"
    />
    <SaleDialog v-model="saleVisible" :items="saleableItems" @saved="handleSaleSaved" />
  </div>
</template>

<script setup lang="ts">
  import {
    ArrowRight,
    Box,
    Coin,
    Collection,
    Goods,
    Money,
    Plus,
    TrendCharts,
    Wallet,
    Warning
  } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import type { InventoryItem, InventorySummary } from '@/types/inventory'
  import type { SalesStats } from '@/types/sales'
  import { getCategoryMeta } from '@/config/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'
  import { formatMoney, formatNumber } from '@/utils/inventory'
  import { fetchInventoryPage } from '@/api/inventory'
  import { fetchCollectionPage } from '@/api/collection'
  import { fetchSalesStats } from '@/api/sales'
  import { useUserStore } from '@/store/modules/user'
  import InventoryDialog from '../inventory/modules/inventory-dialog.vue'
  import RecentMerchShowcase from '../inventory/modules/recent-merch-showcase.vue'
  import SaleDialog from '../sales/modules/sale-dialog.vue'
  import ArtRefreshMeta from '@/components/core/others/art-refresh-meta/index.vue'
  import { useAutoRefresh } from '@/hooks/core/useAutoRefresh'

  defineOptions({ name: 'Workbench' })

  const store = useInventoryStore()
  const userStore = useUserStore()
  const router = useRouter()
  const { hasAuth } = useAuth()
  const canSell = computed(() => hasAuth('inventory:sell') || hasAuth('sales:edit'))
  const canViewCollection = computed(
    () => userStore.info?.menus?.includes('menu:collection') ?? false
  )

  const loading = ref(false)
  const stats = ref<SalesStats | null>(null)
  const inventorySummary = reactive<InventorySummary>({
    totalSku: 0,
    onSaleCount: 0,
    offShelfCount: 0,
    totalStock: 0,
    totalValue: 0,
    outCount: 0
  })
  const collectionSummary = reactive({ totalSku: 0, totalQuantity: 0 })

  const recentMerch = computed(() =>
    [...store.merchItems].sort((a, b) => {
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      return diff !== 0 ? diff : b.id - a.id
    })
  )

  const saleableItems = computed(() => store.merchItems.filter((item) => item.stock > 0))

  const trendPoints = computed(() => stats.value?.trend ?? [])
  const trendTotal = computed(() =>
    trendPoints.value.reduce((sum, point) => sum + Number(point.amount || 0), 0)
  )
  const chartMax = computed(() =>
    Math.max(0, ...trendPoints.value.map((point) => Number(point.amount || 0)))
  )

  const barHeight = (amount: number) => {
    if (!chartMax.value || amount <= 0) return '4px'
    return `${Math.max(2, Math.round((amount / chartMax.value) * 100))}%`
  }

  const formatCompactMoney = (value: number) => {
    if (value >= 10000) return `${(value / 10000).toFixed(1)}w`
    if (value >= 1000) return `${(value / 1000).toFixed(1)}k`
    return `¥${Math.round(value)}`
  }

  const formatShortTime = (value: string) => {
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return '—'
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hh = String(d.getHours()).padStart(2, '0')
    const mm = String(d.getMinutes()).padStart(2, '0')
    return `${m}-${day} ${hh}:${mm}`
  }

  const handleLoadError = (error: unknown) => {
    const code = (error as { code?: number })?.code
    if (code !== 401) {
      ElMessage.error(error instanceof Error ? error.message : '加载工作台数据失败，请稍后重试')
    }
  }

  const loadStats = async () => {
    try {
      stats.value = await fetchSalesStats()
    } catch (error) {
      handleLoadError(error)
    }
  }

  const loadCollectionSummary = async () => {
    if (!canViewCollection.value) {
      Object.assign(collectionSummary, { totalSku: 0, totalQuantity: 0 })
      return
    }
    try {
      const result = await fetchCollectionPage({ current: 1, size: 1 })
      Object.assign(collectionSummary, result.summary)
    } catch (error) {
      handleLoadError(error)
    }
  }

  const refreshAll = async () => {
    loading.value = true
    try {
      const [inventoryPage] = await Promise.all([
        fetchInventoryPage({ current: 1, size: 1 }),
        store.fetchMerchItems(),
        store.fetchDictionaries(),
        loadStats(),
        loadCollectionSummary()
      ])
      Object.assign(inventorySummary, inventoryPage.summary)
    } catch (error) {
      handleLoadError(error)
    } finally {
      loading.value = false
    }
  }

  const { refreshing, lastUpdatedAt, manualRefresh, markUpdated } = useAutoRefresh(refreshAll)

  const handleImageError = (event: Event) => {
    ;(event.target as HTMLImageElement).style.display = 'none'
  }

  const goAddMerch = () => {
    router.push({ name: 'Merch', query: { action: 'add' } })
  }

  const goSales = () => {
    router.push({ name: 'Sales' })
  }

  /* ------------------------------- 记录售出 ------------------------------- */

  const saleVisible = ref(false)

  const openSaleDialog = () => {
    if (saleableItems.value.length === 0) {
      ElMessage.warning('当前没有可售库存，请先在库存管理中入库')
      return
    }
    saleVisible.value = true
  }

  const handleSaleSaved = async () => {
    await refreshAll()
  }

  /* ------------------------------- 编辑周边 ------------------------------- */

  const dialogVisible = ref(false)
  const editingItem = ref<InventoryItem | null>(null)

  const openEdit = (item: InventoryItem) => {
    editingItem.value = item
    dialogVisible.value = true
  }

  const handleMerchSaved = async () => {
    await refreshAll()
  }

  onMounted(async () => {
    await refreshAll()
    markUpdated()
  })
</script>

<style scoped>
  .workbench-page {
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

  .summary-icon.is-profit {
    color: #0f9b74;
    background: rgb(24 163 120 / 14%);
  }

  .summary-icon.is-teal {
    color: #128a8a;
    background: rgb(18 138 138 / 14%);
  }

  .summary-icon.is-cyan {
    color: #0d9db8;
    background: rgb(64 202 222 / 16%);
  }

  .summary-icon.is-pink {
    color: #d65a9b;
    background: rgb(226 108 168 / 14%);
  }

  .summary-icon.is-orange {
    color: #e8861a;
    background: rgb(255 182 72 / 20%);
  }

  .summary-icon.is-red {
    color: #e56060;
    background: rgb(245 108 108 / 15%);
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

  .insight-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.55fr) minmax(320px, 1fr);
    gap: 16px;
  }

  .chart-card,
  .recent-sales-card {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 16px 20px 18px;
  }

  .card-head {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .card-caption {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .card-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .card-sub {
    font-size: 12px;
    color: var(--art-gray-400);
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

  .chart-total {
    display: inline-flex;
    gap: 5px;
    align-items: baseline;
    padding: 4px 10px;
    font-size: 12px;
    color: var(--art-gray-500);
    background: var(--art-gray-100);
    border-radius: 999px;
  }

  .chart-total strong {
    font-size: 14px;
    font-weight: 700;
    color: var(--el-color-primary);
  }

  .link-icon {
    margin-left: 4px;
  }

  .chart-body {
    display: flex;
    gap: 10px;
    align-items: stretch;
  }

  .chart-y-axis {
    display: flex;
    flex: none;
    flex-direction: column;
    justify-content: space-between;
    width: 44px;
    height: 160px;
    padding-top: 18px;
    font-size: 11px;
    color: var(--art-gray-400);
    text-align: right;
  }

  .chart-area {
    position: relative;
    flex: 1;
    min-width: 0;
  }

  .chart-grid {
    position: absolute;
    top: 18px;
    right: 0;
    left: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 142px;
    pointer-events: none;
  }

  .chart-grid span {
    width: 100%;
    border-top: 1px dashed var(--art-gray-200);
  }

  .chart-grid span:last-child {
    border-top-style: solid;
  }

  .chart-bars {
    position: relative;
    z-index: 1;
    display: flex;
    gap: 6px;
    align-items: flex-end;
    height: 160px;
    padding: 18px 2px 0;
  }

  .bar-col {
    display: flex;
    flex: 1;
    align-items: flex-end;
    justify-content: center;
    min-width: 0;
    height: 100%;
  }

  .bar-slot {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    width: 100%;
    height: 100%;
    border-radius: 8px 8px 0 0;
    transition: background-color 0.18s ease;
  }

  .bar-col:hover .bar-slot {
    background: color-mix(in srgb, var(--el-color-primary) 5%, transparent);
  }

  .bar {
    position: relative;
    width: min(64%, 16px);
    min-width: 6px;
    min-height: 4px;
    background: linear-gradient(180deg, #8fb0ff 0%, #5b82f3 100%);
    border-radius: 8px 8px 4px 4px;
    transition: filter 0.18s ease;
  }

  .bar-col:hover .bar {
    filter: brightness(0.95);
  }

  .bar.is-today {
    background: linear-gradient(180deg, #6f96ff 0%, var(--el-color-primary) 100%);
  }

  .bar-zero {
    width: 5px;
    height: 5px;
    margin-bottom: 2px;
    background: var(--art-gray-200);
    border-radius: 50%;
  }

  .bar-value {
    position: absolute;
    top: -20px;
    left: 50%;
    padding: 1px 5px;
    font-size: 10px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--el-color-primary);
    white-space: nowrap;
    background: color-mix(in srgb, var(--el-color-primary) 10%, #fff);
    border-radius: 6px;
    transform: translateX(-50%);
  }

  .chart-labels {
    display: flex;
    gap: 6px;
    padding: 8px 2px 0;
  }

  .bar-label {
    flex: 1;
    min-width: 0;
    font-size: 11px;
    color: var(--art-gray-400);
    text-align: center;
    white-space: nowrap;
  }

  .chart-empty {
    position: absolute;
    inset: 18px 0 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    color: var(--art-gray-400);
    pointer-events: none;
  }

  .recent-sales-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .recent-sale-item {
    display: flex;
    gap: 10px;
    align-items: center;
    width: 100%;
    padding: 8px;
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 10px;
    transition:
      background 0.2s ease,
      border-color 0.2s ease;
  }

  .recent-sale-item:hover {
    background: var(--art-gray-50);
    border-color: var(--art-gray-200);
  }

  .sale-cover {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    overflow: hidden;
    font-size: 20px;
    border: 1px solid var(--art-gray-200);
    border-radius: 10px;
  }

  .sale-cover img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .sale-info {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .sale-name {
    overflow: hidden;
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-900);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sale-meta {
    overflow: hidden;
    font-size: 11px;
    color: var(--art-gray-400);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sale-right {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 4px;
    align-items: flex-end;
  }

  .sale-amount {
    font-size: 13px;
    font-weight: 700;
    color: #18a378;
  }

  .sale-time {
    font-size: 11px;
    color: var(--art-gray-400);
  }

  @media (width <= 1280px) {
    .summary-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media (width <= 1100px) {
    .summary-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .insight-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (width <= 800px) {
    .workbench-page {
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

    .chart-card,
    .recent-sales-card {
      padding: 14px 12px;
    }

    .card-head {
      margin-bottom: 8px;
    }

    .card-sub {
      display: none;
    }

    .chart-body {
      gap: 6px;
    }

    .chart-y-axis {
      width: 34px;
      height: 130px;
      padding-top: 16px;
      font-size: 10px;
    }

    .chart-grid {
      top: 16px;
      height: 114px;
    }

    .chart-bars {
      gap: 3px;
      height: 130px;
      padding: 16px 0 0;
    }

    .bar-value {
      top: -18px;
      padding: 0 4px;
      font-size: 9px;
    }

    .chart-labels {
      gap: 3px;
      padding-top: 6px;
    }

    .bar-label {
      font-size: 9px;
    }

    .chart-labels .bar-label:nth-child(odd) {
      display: none;
    }

    .chart-empty {
      top: 16px;
      bottom: 24px;
      padding: 0 8px;
      font-size: 11px;
      text-align: center;
    }

    .sale-name {
      font-size: 12px;
    }

    .sale-meta {
      font-size: 10px;
    }
  }
</style>
