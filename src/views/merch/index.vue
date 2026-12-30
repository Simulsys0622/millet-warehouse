<!-- 周边管理：全账号共享的周边档案 -->
<template>
  <div class="merch-page">
    <header class="page-heading">
      <div>
        <h2 class="page-title">周边管理</h2>
        <p class="page-subtitle">
          维护周边的图片、系列、角色、售价与售卖状态；档案与可出售库存全账号共享，个人收藏按账号独立
        </p>
      </div>
      <ElButton v-if="hasAuth('merch:add')" type="primary" :icon="Plus" @click="openAdd"
        >新增周边</ElButton
      >
    </header>

    <div class="art-card filter-card">
      <div class="filter-main">
        <ElInput
          v-model="filters.keyword"
          class="keyword-input"
          clearable
          placeholder="搜索商品名称"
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
        <ElSelect v-model="filters.status" class="filter-select" clearable placeholder="销售状态">
          <ElOption
            v-for="item in INVENTORY_STATUS_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
        <ElButton @click="resetFilters">重置筛选</ElButton>
      </div>
      <span class="filter-tip">周边档案全账号共享；展示的库存为全店共享的可出售库存</span>
    </div>

    <div v-loading="loading" class="art-card merch-list-card">
      <div class="list-toolbar">
        <div class="list-caption">
          <span>周边档案</span>
          <span class="count-badge">{{ total }}</span>
        </div>
        <span class="list-hint"
          >删除档案后，可出售库存、个人收藏与销售记录中的该商品也会一起移除</span
        >
      </div>

      <template v-if="total">
        <div class="merch-grid">
          <article v-for="item in pageItems" :key="item.id" class="merch-card">
            <div class="merch-cover">
              <span class="merch-emoji">{{ getCategoryMeta(item.category).emoji }}</span>
              <img
                v-if="item.imageUrl"
                :key="item.imageUrl"
                :src="item.imageUrl"
                :alt="item.name"
                data-preview-image
                loading="lazy"
                @error="handleImageError"
              />
              <span class="merch-status" :class="`is-${getInventoryDisplayStatus(item).state}`">
                <i></i>{{ getInventoryDisplayStatus(item).label }}
              </span>
            </div>

            <div class="merch-body">
              <h3 class="merch-name" :title="item.name">{{ item.name }}</h3>
              <p class="merch-sku">{{ item.sku }}</p>

              <div class="merch-tags">
                <span
                  class="category-pill"
                  :style="{
                    color: getCategoryMeta(item.category).color,
                    backgroundColor: getCategoryMeta(item.category).color + '1a'
                  }"
                >
                  {{ item.category }}
                </span>
                <span v-if="item.series" class="series-tag">{{ item.series }}</span>
              </div>

              <div class="merch-meta">
                <span class="merch-ip">{{ item.ip }}</span>
                <span class="merch-role" :title="item.role">{{ item.role || '—' }}</span>
              </div>

              <div class="merch-footer">
                <div class="merch-price-block">
                  <span class="merch-price">{{ formatMoney(item.price) }}</span>
                  <span class="merch-stock">库存 {{ item.stock }} 件</span>
                </div>
                <div class="merch-actions">
                  <ElButton
                    v-if="hasAuth('merch:edit')"
                    link
                    type="primary"
                    size="small"
                    @click="openEdit(item)"
                    >编辑</ElButton
                  >
                  <ElButton
                    v-if="hasAuth('merch:delete')"
                    link
                    type="danger"
                    size="small"
                    @click="handleDelete(item)"
                    >删除</ElButton
                  >
                </div>
              </div>
            </div>
          </article>
        </div>

        <div class="pagination-row">
          <ElPagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :total="total"
            :page-sizes="[10, 20, 30, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
          />
        </div>
      </template>

      <ElEmpty v-else :description="emptyDescription" :image-size="96">
        <ElButton
          v-if="!hasActiveFilters && total === 0 && hasAuth('merch:add')"
          type="primary"
          :icon="Plus"
          @click="openAdd"
        >
          新增周边
        </ElButton>
      </ElEmpty>
    </div>

    <InventoryDialog
      v-model="dialogVisible"
      :mode="dialogMode"
      :item="editingItem"
      @saved="loadMerchPage"
    />
  </div>
</template>

<script setup lang="ts">
  import { Plus, Search } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { InventoryItem, InventoryStatus, MerchCategory } from '@/types/inventory'
  import {
    getCategoryMeta,
    getInventoryDisplayStatus,
    INVENTORY_STATUS_OPTIONS
  } from '@/config/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'
  import { formatMoney } from '@/utils/inventory'
  import { fetchMerchPage, type MerchPageQuery } from '@/api/inventory'
  import InventoryDialog from '../inventory/modules/inventory-dialog.vue'

  defineOptions({ name: 'Merch' })

  const store = useInventoryStore()
  const route = useRoute()
  const router = useRouter()
  const { hasAuth } = useAuth()

  const filters = reactive<{
    keyword: string
    ip: string
    role: string
    category: MerchCategory | ''
    series: string
    status: InventoryStatus | ''
  }>({
    keyword: '',
    ip: '',
    role: '',
    category: '',
    series: '',
    status: ''
  })

  const roleOptions = computed(() => {
    const currentIp = store.ips.find((ip) => ip.name === filters.ip)
    if (!currentIp) return []
    return [
      ...new Set(
        store.characters.filter((item) => item.ipId === currentIp.id).map((item) => item.name)
      )
    ]
  })

  const hasActiveFilters = computed(
    () =>
      !!filters.keyword.trim() ||
      !!filters.ip ||
      !!filters.role ||
      !!filters.category ||
      !!filters.series ||
      !!filters.status
  )

  const resetFilters = () => {
    filters.keyword = ''
    filters.ip = ''
    filters.role = ''
    filters.category = ''
    filters.series = ''
    filters.status = ''
  }

  const handleLoadError = (error: unknown) => {
    const code = (error as { code?: number })?.code
    if (code !== 401) {
      ElMessage.error(error instanceof Error ? error.message : '加载周边失败，请稍后重试')
    }
  }

  const handleImageError = (event: Event) => {
    ;(event.target as HTMLImageElement).style.display = 'none'
  }

  const currentPage = ref(1)
  const pageSize = ref(10)
  const pageItems = ref<InventoryItem[]>([])
  const total = ref(0)
  const loading = ref(false)

  const emptyDescription = computed(() => {
    if (hasActiveFilters.value) return '没有找到匹配的周边'
    return hasAuth('merch:add')
      ? '还没有周边档案，点击「新增周边」开始记录'
      : '还没有周边档案，请联系管理员新增'
  })

  let loadTimer: ReturnType<typeof setTimeout> | undefined
  let loadSeq = 0

  const loadMerchPage = async () => {
    const seq = ++loadSeq
    loading.value = true
    try {
      const query: MerchPageQuery = { current: currentPage.value, size: pageSize.value }
      if (filters.keyword.trim()) query.keyword = filters.keyword.trim()
      if (filters.ip) query.ip = filters.ip
      if (filters.role) query.role = filters.role
      if (filters.category) query.category = filters.category
      if (filters.series) query.series = filters.series
      if (filters.status) query.status = filters.status

      const result = await fetchMerchPage(query)
      if (seq !== loadSeq) return
      pageItems.value = result.items
      total.value = result.total
      if (currentPage.value > 1 && result.items.length === 0) {
        currentPage.value = Math.max(1, Math.ceil(result.total / pageSize.value))
      }
    } catch (error) {
      if (seq === loadSeq) handleLoadError(error)
    } finally {
      if (seq === loadSeq) loading.value = false
    }
  }

  const scheduleLoad = (delay = 0) => {
    if (loadTimer) clearTimeout(loadTimer)
    loadTimer = setTimeout(() => {
      loadTimer = undefined
      void loadMerchPage()
    }, delay)
  }

  watch(
    () => filters.ip,
    () => {
      if (filters.role && !roleOptions.value.includes(filters.role)) filters.role = ''
    }
  )

  watch(
    filters,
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
    if (loadTimer) clearTimeout(loadTimer)
    loadSeq++
  })

  /* -------------------------------- 新增 / 编辑 ------------------------------- */

  const dialogVisible = ref(false)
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
      `删除周边档案「${row.name}」（${row.sku}）后，该商品会从全店可出售库存、各账号的个人收藏和销售记录中一并移除，确定删除吗？`,
      '删除周边档案',
      {
        confirmButtonText: '确认删除',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
      .then(async () => {
        try {
          await store.removeArchive(row.id)
          await loadMerchPage()
          ElMessage.success(`周边档案「${row.name}」已删除`)
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '删除失败，请稍后重试')
        }
      })
      .catch(() => {})
  }

  /* --------------------------------- 加载数据 -------------------------------- */

  onMounted(async () => {
    try {
      await Promise.all([store.fetchDictionaries(), loadMerchPage()])
    } catch (error) {
      handleLoadError(error)
    }
    if (route.query.action === 'add') {
      if (hasAuth('merch:add')) openAdd()
      router.replace({ name: 'Merch' })
    }
  })
</script>

<style scoped>
  .merch-page {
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

  .merch-list-card {
    min-height: 360px;
    padding: 18px 20px 16px;
  }

  .list-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
  }

  .list-caption {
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

  .list-hint {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .merch-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 16px;
  }

  .merch-card {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--default-box-color);
    border: 1px solid var(--art-gray-200);
    border-radius: 14px;
    transition:
      transform 0.2s ease,
      border-color 0.2s ease,
      box-shadow 0.2s ease;
  }

  .merch-card:hover {
    border-color: color-mix(in srgb, var(--el-color-primary) 45%, var(--art-gray-200));
    box-shadow: 0 10px 24px rgb(50 70 110 / 10%);
    transform: translateY(-2px);
  }

  .merch-cover {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    aspect-ratio: 3 / 3;
    overflow: hidden;
  }

  .merch-emoji {
    font-size: 48px;
    line-height: 1;
    opacity: 0.9;
  }

  .merch-cover img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .merch-status {
    position: absolute;
    top: 10px;
    right: 10px;
    display: inline-flex;
    gap: 5px;
    align-items: center;
    padding: 3px 8px;
    font-size: 11px;
    font-weight: 600;
    color: #0e9a72;
    background: rgb(255 255 255 / 88%);
    border-radius: 999px;
  }

  .merch-status i {
    width: 6px;
    height: 6px;
    background: currentcolor;
    border-radius: 50%;
  }

  .merch-status.is-off,
  .merch-status.is-untracked {
    color: var(--art-gray-500);
  }

  .merch-status.is-out {
    color: #e8861a;
  }

  .merch-body {
    display: flex;
    flex: 1;
    flex-direction: column;
    padding: 14px;
  }

  .merch-name {
    margin: 0;
    overflow: hidden;
    font-size: 15px;
    font-weight: 600;
    color: var(--art-gray-900);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .merch-sku {
    margin: 4px 0 0;
    overflow: hidden;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    color: var(--art-gray-400);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .merch-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    min-height: 22px;
    margin-top: 10px;
  }

  .category-pill,
  .series-tag {
    padding: 2px 8px;
    font-size: 11px;
    border-radius: 999px;
  }

  .category-pill {
    font-weight: 500;
  }

  .series-tag {
    color: var(--art-gray-500);
    background: var(--art-gray-100);
  }

  .merch-meta {
    display: flex;
    gap: 8px;
    justify-content: space-between;
    margin-top: 10px;
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .merch-role {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .merch-footer {
    display: flex;
    gap: 8px;
    align-items: flex-end;
    justify-content: space-between;
    padding-top: 12px;
    margin-top: auto;
  }

  .merch-price-block {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .merch-price {
    font-size: 16px;
    font-weight: 700;
    line-height: 1.2;
    color: var(--art-gray-900);
  }

  .merch-stock {
    font-size: 11px;
    color: var(--art-gray-400);
  }

  .merch-actions {
    display: flex;
    flex-wrap: nowrap;
    gap: 2px;
  }

  .pagination-row {
    display: flex;
    justify-content: flex-end;
    padding-top: 16px;
  }

  @media (width <= 1280px) {
    .merch-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  @media (width <= 1040px) {
    .merch-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media (width <= 900px) {
    .merch-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (width <= 760px) {
    .merch-page {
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

    .page-heading > .el-button {
      width: 100%;
      height: 38px;
      margin-left: 0;
      border-radius: 10px;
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

    .filter-select {
      flex: 1 1 calc(50% - 4px);
      width: auto !important;
      min-width: 0;
    }

    .filter-main .el-button {
      flex: 1 1 100%;
      margin-left: 0;
    }

    .filter-tip {
      display: none;
    }

    .merch-list-card {
      min-height: auto;
      padding: 14px 10px 12px;
    }

    .list-toolbar {
      gap: 4px;
      margin-bottom: 10px;
    }

    .list-hint {
      display: none;
    }

    .merch-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .merch-card:hover {
      border-color: var(--art-gray-200);
      box-shadow: none;
      transform: none;
    }

    .merch-body {
      padding: 10px;
    }

    .merch-name {
      font-size: 13px;
    }

    .merch-sku {
      margin-top: 3px;
      font-size: 10px;
    }

    .merch-tags {
      gap: 4px;
      min-height: 0;
      margin-top: 6px;
    }

    .category-pill,
    .series-tag {
      padding: 1px 6px;
      font-size: 10px;
    }

    .merch-meta {
      gap: 4px;
      margin-top: 6px;
      font-size: 11px;
    }

    .merch-status {
      top: 6px;
      right: 6px;
      padding: 2px 6px;
      font-size: 10px;
    }

    .merch-footer {
      flex-wrap: wrap;
      gap: 4px;
      padding-top: 8px;
    }

    .merch-price {
      font-size: 14px;
    }

    .merch-stock {
      font-size: 10px;
    }

    .merch-actions {
      gap: 0;
      justify-content: flex-end;
      width: 100%;
    }

    .merch-actions .el-button {
      height: 22px;
      padding: 0 4px;
      font-size: 11px;
    }

    .pagination-row {
      justify-content: center;
      padding-top: 12px;
    }

    .pagination-row :deep(.el-pagination) {
      flex-wrap: wrap;
      row-gap: 6px;
      justify-content: center;
    }
  }
</style>
