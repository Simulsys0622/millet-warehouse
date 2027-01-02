<!-- 周边管理：全账号共享的周边档案 -->
<template>
  <div class="merch-page">
    <header class="page-heading">
      <div>
        <h2 class="page-title">周边管理</h2>
        <p class="page-subtitle">
          维护周边的图片、品类、主题、角色、售价与售卖状态；档案与可出售库存全账号共享，个人收藏按账号独立
        </p>
      </div>
      <div class="heading-actions">
        <ArtRefreshMeta
          :updated-at="lastUpdatedAt"
          :loading="refreshing"
          @refresh="manualRefresh"
        />
        <ElButton v-if="hasAuth('merch:add')" type="primary" :icon="Plus" @click="openAdd"
          >新增周边</ElButton
        >
      </div>
    </header>

    <div class="art-card sticky-panel">
      <div
        class="filter-card"
        :class="{ 'is-mobile-expanded': filtersExpanded, 'has-batch': selectedIds.length > 0 }"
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
        <div v-if="hasAuth('merch:edit') && pageItems.length" class="filter-batch">
          <div class="batch-toolbar" :class="{ 'is-active': selectedIds.length > 0 }">
            <ElCheckbox
              :model-value="allPageSelected"
              :indeterminate="somePageSelected"
              @change="toggleSelectAllPage"
            >
              全选本页
            </ElCheckbox>
            <template v-if="selectedIds.length">
              <span class="batch-toolbar-divider"></span>
              <span class="batch-toolbar-count">已选 {{ selectedIds.length }} 款</span>
              <ElButton link size="small" class="batch-clear-btn" @click="clearSelection">
                清空
              </ElButton>
            </template>
            <ElButton
              type="primary"
              size="small"
              :plain="!selectedIds.length"
              :disabled="!selectedIds.length"
              @click="openBatchEdit"
            >
              批量修改{{ selectedIds.length ? `（${selectedIds.length}）` : '' }}
            </ElButton>
          </div>
        </div>
      </div>
    </div>

    <div v-loading="loading" class="art-card merch-list-card">
      <div class="list-toolbar">
        <div class="list-caption">
          <span>周边档案</span>
          <span class="count-badge">{{ total }}</span>
        </div>
        <div class="list-toolbar-right">
          <span class="list-hint"
            >周边档案全账号共享；展示的库存为全店共享的可出售库存。删除档案后，可出售库存、个人收藏与销售记录中的该商品也会一起移除</span
          >
        </div>
      </div>

      <template v-if="total">
        <div class="merch-grid">
          <article
            v-for="item in pageItems"
            :key="item.id"
            class="merch-card"
            :class="{
              'is-selected': selectedIds.includes(item.id),
              'is-selectable': hasAuth('merch:edit')
            }"
            @click="handleCardClick(item)"
          >
            <div class="merch-cover">
              <button
                v-if="hasAuth('merch:edit')"
                type="button"
                class="merch-check"
                :class="{ 'is-checked': selectedIds.includes(item.id) }"
                :aria-label="selectedIds.includes(item.id) ? '取消选择' : '选择商品'"
                :aria-pressed="selectedIds.includes(item.id)"
                @click.stop="toggleSelect(item.id, !selectedIds.includes(item.id))"
              >
                <ArtSvgIcon icon="ri:check-line" />
              </button>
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
                <span v-if="item.theme" class="theme-tag">{{ item.theme }}</span>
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
                    @click.stop="openEdit(item)"
                    >编辑</ElButton
                  >
                  <ElButton
                    v-if="hasAuth('merch:delete')"
                    link
                    type="danger"
                    size="small"
                    @click.stop="handleDelete(item)"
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
      @saved="reloadMerchData"
    />

    <ElDialog
      v-model="batchVisible"
      title="批量修改周边"
      width="min(540px, 94vw)"
      align-center
      destroy-on-close
      :close-on-click-modal="false"
    >
      <div class="batch-hero">
        <div class="batch-hero-icon">
          <ArtSvgIcon icon="ri:edit-2-line" />
        </div>
        <div class="batch-hero-text">
          <p class="batch-hero-title">已选择 {{ selectedIds.length }} 款周边</p>
          <p class="batch-hero-sub">开启需要修改的字段并填写新值，未开启的字段保持原样。</p>
        </div>
      </div>
      <ElAlert
        v-if="selectedIds.length && !batchSameIp"
        class="batch-alert"
        type="warning"
        :closable="false"
        show-icon
        title="所选商品不属于同一个 IP，主题只能在同一个 IP 内批量修改；品类不受影响。"
      />
      <div class="batch-fields">
        <div class="batch-field" :class="{ 'is-active': batchForm.useCategory }">
          <div class="batch-field-head">
            <div class="batch-field-title">
              <span class="batch-field-name">品类</span>
              <span class="batch-field-hint">修改后商品名称会自动同步</span>
            </div>
            <ElSwitch v-model="batchForm.useCategory" />
          </div>
          <ElCascader
            v-model="batchForm.category"
            class="batch-control"
            :options="categoryOptions"
            :props="{
              emitPath: false,
              expandTrigger: 'hover',
              checkStrictly: true,
              checkOnClickNode: true,
              showPrefix: false
            }"
            :disabled="!batchForm.useCategory"
            clearable
            filterable
            placeholder="选择要修改的品类"
            @change="handleBatchCategoryChange"
          />
        </div>
        <div
          class="batch-field"
          :class="{ 'is-active': batchForm.useTheme, 'is-disabled': !batchSameIp }"
        >
          <div class="batch-field-head">
            <div class="batch-field-title">
              <span class="batch-field-name">主题</span>
              <span class="batch-field-hint">
                {{ batchSameIp ? '不选择则清空主题' : '所选商品跨 IP，无法统一修改' }}
              </span>
            </div>
            <ElSwitch v-model="batchForm.useTheme" :disabled="!batchSameIp" />
          </div>
          <ElSelect
            v-model="batchForm.themeId"
            class="batch-control"
            :disabled="!batchForm.useTheme || !batchSameIp"
            clearable
            filterable
            placeholder="留空表示清空主题"
          >
            <ElOption
              v-for="item in batchThemeOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </ElSelect>
        </div>
      </div>
      <template #footer>
        <ElButton :disabled="batchSaving" @click="batchVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="batchSaving" @click="submitBatchEdit">
          确认修改
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { ArrowDown, Filter, Plus, Search } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { InventoryItem, InventoryStatus } from '@/types/inventory'
  import {
    buildCategoryCascaderOptions,
    getCategoryMeta,
    getInventoryDisplayStatus,
    getRoleNamesByVersionDesc,
    INVENTORY_STATUS_OPTIONS,
    isCategoryGroup
  } from '@/config/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'
  import { formatMoney } from '@/utils/inventory'
  import {
    batchUpdateMerch,
    fetchMerchPage,
    type BatchUpdateMerchPayload,
    type MerchPageQuery
  } from '@/api/inventory'
  import InventoryDialog from '../inventory/modules/inventory-dialog.vue'
  import ArtRefreshMeta from '@/components/core/others/art-refresh-meta/index.vue'
  import { useAutoRefresh } from '@/hooks/core/useAutoRefresh'

  defineOptions({ name: 'Merch' })

  const store = useInventoryStore()
  const route = useRoute()
  const router = useRouter()
  const { hasAuth } = useAuth()

  const filters = reactive<{
    keyword: string
    ip: string
    role: string
    category: string
    theme: string
    status: InventoryStatus | ''
  }>({
    keyword: '',
    ip: '',
    role: '',
    category: '',
    theme: '',
    status: ''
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
        filters.status
      ].filter(Boolean).length
  )
  const hasActiveFilters = computed(() => activeFilterCount.value > 0)

  const resetFilters = () => {
    filters.keyword = ''
    filters.ip = ''
    filters.role = ''
    filters.category = ''
    filters.theme = ''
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

  /* -------------------------------- 批量修改 -------------------------------- */

  const selectedIds = ref<number[]>([])
  const selectedItems = computed(() =>
    pageItems.value.filter((item) => selectedIds.value.includes(item.id))
  )
  const allPageSelected = computed(
    () =>
      pageItems.value.length > 0 &&
      pageItems.value.every((item) => selectedIds.value.includes(item.id))
  )
  const somePageSelected = computed(() => selectedIds.value.length > 0 && !allPageSelected.value)

  const toggleSelect = (id: number, checked: string | number | boolean) => {
    if (checked) {
      if (!selectedIds.value.includes(id)) selectedIds.value = [...selectedIds.value, id]
    } else {
      selectedIds.value = selectedIds.value.filter((item) => item !== id)
    }
  }

  const toggleSelectAllPage = (checked: string | number | boolean) => {
    selectedIds.value = checked ? pageItems.value.map((item) => item.id) : []
  }

  const clearSelection = () => {
    selectedIds.value = []
  }

  const handleCardClick = (item: InventoryItem) => {
    if (!hasAuth('merch:edit')) return
    toggleSelect(item.id, !selectedIds.value.includes(item.id))
  }

  const batchVisible = ref(false)
  const batchSaving = ref(false)
  const batchForm = reactive<{
    useCategory: boolean
    category: string
    useTheme: boolean
    themeId: number | null
  }>({
    useCategory: false,
    category: '',
    useTheme: false,
    themeId: null
  })

  const batchSameIp = computed(
    () =>
      selectedItems.value.length === 0 ||
      new Set(selectedItems.value.map((item) => item.ipId)).size <= 1
  )
  const batchIpId = computed<number | null>(() => {
    if (!batchSameIp.value || selectedItems.value.length === 0) return null
    return selectedItems.value[0].ipId
  })
  const batchThemeOptions = computed(() =>
    batchIpId.value == null
      ? store.themes
      : store.themes.filter((item) => item.ipId === batchIpId.value)
  )

  const getCommonValue = <T,>(
    items: InventoryItem[],
    getter: (item: InventoryItem) => T
  ): { same: boolean; value?: T } => {
    if (!items.length) return { same: false }
    const first = getter(items[0])
    return items.every((item) => Object.is(getter(item), first))
      ? { same: true, value: first }
      : { same: false }
  }

  const openBatchEdit = () => {
    const items = selectedItems.value
    if (!items.length) return

    const commonCategory = getCommonValue(items, (item) => item.category || '')
    const commonTheme = getCommonValue(items, (item) => item.themeId)

    batchForm.useCategory = commonCategory.same && !!commonCategory.value
    batchForm.category = commonCategory.same && commonCategory.value ? commonCategory.value : ''
    batchForm.useTheme = batchSameIp.value && commonTheme.same && commonTheme.value != null
    batchForm.themeId =
      batchSameIp.value && commonTheme.same && commonTheme.value != null ? commonTheme.value : null
    batchVisible.value = true
  }

  const handleBatchCategoryChange = (value: unknown) => {
    if (typeof value !== 'string' || !value) return
    const selected = store.categories.find((item) => item.name === value)
    if (selected && isCategoryGroup(store.categories, selected)) {
      ElMessage.warning('该层级是品类分组，请选择更具体的品类或款型')
      batchForm.category = ''
    }
  }

  const normalizeBatchId = (value: unknown) =>
    typeof value === 'number' && value > 0 ? value : null

  const submitBatchEdit = async () => {
    if (batchSaving.value) return
    if (!batchForm.useCategory && !batchForm.useTheme) {
      ElMessage.warning('请至少勾选一项要修改的内容')
      return
    }
    if (batchForm.useCategory && !batchForm.category) {
      ElMessage.warning('请选择要修改的品类')
      return
    }
    if (batchForm.useCategory) {
      const selected = store.categories.find((item) => item.name === batchForm.category)
      if (selected && isCategoryGroup(store.categories, selected)) {
        ElMessage.warning('该层级是品类分组，请选择更具体的品类或款型')
        return
      }
    }
    const payload: BatchUpdateMerchPayload = { ids: [...selectedIds.value] }
    if (batchForm.useCategory) payload.category = batchForm.category
    if (batchForm.useTheme && batchSameIp.value) {
      payload.themeId = normalizeBatchId(batchForm.themeId)
    }

    batchSaving.value = true
    try {
      const updated = await batchUpdateMerch(payload)
      batchVisible.value = false
      selectedIds.value = []
      await Promise.all([loadMerchPage(), store.fetchDictionaries(), store.fetchMerchItems()])
      ElMessage.success(
        updated.length > 0 ? `已批量修改 ${updated.length} 款周边` : '所选周边无需修改'
      )
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '批量修改失败，请稍后重试')
    } finally {
      batchSaving.value = false
    }
  }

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
    selectedIds.value = []
    try {
      const query: MerchPageQuery = { current: currentPage.value, size: pageSize.value }
      if (filters.keyword.trim()) query.keyword = filters.keyword.trim()
      if (filters.ip) query.ip = filters.ip
      if (filters.role) query.role = filters.role
      if (filters.category) query.category = filters.category
      if (filters.theme) query.theme = filters.theme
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

  const reloadMerchData = async () => {
    await Promise.all([loadMerchPage(), store.fetchMerchItems()])
  }

  const refreshMerchPage = async () => {
    await Promise.all([reloadMerchData(), store.fetchDictionaries()])
  }

  const { refreshing, lastUpdatedAt, manualRefresh, markUpdated } = useAutoRefresh(refreshMerchPage)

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
          await reloadMerchData()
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
      await Promise.all([store.fetchDictionaries(), store.fetchMerchItems(), loadMerchPage()])
      markUpdated()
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
    padding: 0;
    margin-bottom: 14px;
  }

  .list-caption {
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

  .list-toolbar-right {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    justify-content: flex-end;
  }

  .list-hint {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .batch-toolbar {
    display: flex;
    gap: 8px;
    align-items: center;
    height: 34px;
    padding: 0 7px 0 12px;
    background: var(--art-gray-100);
    border: 1px solid transparent;
    border-radius: 999px;
    transition:
      background-color 0.18s ease,
      border-color 0.18s ease,
      box-shadow 0.18s ease;
  }

  .batch-toolbar.is-active {
    background: color-mix(in srgb, var(--el-color-primary) 7%, var(--default-box-color));
    border-color: color-mix(in srgb, var(--el-color-primary) 22%, transparent);
    box-shadow: 0 4px 12px color-mix(in srgb, var(--el-color-primary) 10%, transparent);
  }

  .batch-toolbar :deep(.el-checkbox) {
    height: 24px;
    margin-right: 0;
  }

  .batch-toolbar :deep(.el-checkbox__label) {
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .batch-toolbar-divider {
    width: 1px;
    height: 14px;
    background: var(--art-gray-300);
  }

  .batch-toolbar-count {
    font-size: 12px;
    font-weight: 500;
    color: var(--el-color-primary);
    white-space: nowrap;
  }

  .batch-toolbar .el-button {
    height: 26px;
    padding: 0 12px;
    border-radius: 999px;
  }

  .batch-toolbar .batch-clear-btn {
    padding: 0;
    font-size: 12px;
  }

  .merch-check {
    position: absolute;
    top: 10px;
    left: 10px;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    font-size: 15px;
    color: #fff;
    cursor: pointer;
    background: rgb(255 255 255 / 78%);
    backdrop-filter: blur(6px);
    border: 1.5px solid rgb(255 255 255 / 92%);
    border-radius: 50%;
    box-shadow: 0 2px 8px rgb(31 45 77 / 18%);
    opacity: 0.85;
    transition:
      transform 0.16s ease,
      opacity 0.16s ease,
      background-color 0.16s ease,
      border-color 0.16s ease,
      box-shadow 0.16s ease;
  }

  .merch-check :deep(svg) {
    opacity: 0;
    transition:
      opacity 0.16s ease,
      transform 0.16s ease;
    transform: scale(0.6);
  }

  .merch-card:hover .merch-check,
  .merch-check:focus-visible,
  .merch-check.is-checked {
    opacity: 1;
  }

  .merch-check:hover {
    color: var(--el-color-primary);
    border-color: color-mix(in srgb, var(--el-color-primary) 45%, #fff);
    transform: scale(1.06);
  }

  .merch-check.is-checked {
    color: #fff;
    background: var(--el-color-primary);
    border-color: var(--el-color-primary);
    box-shadow: 0 3px 10px color-mix(in srgb, var(--el-color-primary) 45%, transparent);
  }

  .merch-check.is-checked :deep(svg) {
    opacity: 1;
    transform: scale(1);
  }

  .merch-card.is-selected {
    border-color: var(--el-color-primary);
    box-shadow:
      0 0 0 1px color-mix(in srgb, var(--el-color-primary) 45%, transparent),
      0 8px 22px color-mix(in srgb, var(--el-color-primary) 14%, transparent);
  }

  .batch-hero {
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 12px 14px;
    margin-bottom: 14px;
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--el-color-primary) 10%, #fff),
      color-mix(in srgb, var(--el-color-primary) 3%, #fff)
    );
    border: 1px solid color-mix(in srgb, var(--el-color-primary) 16%, #fff);
    border-radius: 12px;
  }

  .batch-hero-icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    font-size: 18px;
    color: var(--el-color-primary);
    background: #fff;
    border-radius: 10px;
    box-shadow: 0 4px 12px color-mix(in srgb, var(--el-color-primary) 14%, transparent);
  }

  .batch-hero-title {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    line-height: 20px;
    color: var(--art-gray-900);
  }

  .batch-hero-sub {
    margin: 3px 0 0;
    font-size: 12px;
    line-height: 18px;
    color: var(--art-gray-500);
  }

  .batch-alert {
    margin-bottom: 12px;
    border-radius: 10px;
  }

  .batch-fields {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .batch-field {
    padding: 12px 14px 14px;
    background: #fafbfd;
    border: 1px solid var(--art-gray-200);
    border-radius: 12px;
    transition:
      border-color 0.18s ease,
      background-color 0.18s ease,
      box-shadow 0.18s ease;
  }

  .batch-field.is-active {
    background: color-mix(in srgb, var(--el-color-primary) 3%, #fff);
    border-color: color-mix(in srgb, var(--el-color-primary) 35%, var(--art-gray-200));
    box-shadow: 0 4px 14px color-mix(in srgb, var(--el-color-primary) 8%, transparent);
  }

  .batch-field.is-disabled {
    opacity: 0.72;
  }

  .batch-field-head {
    display: flex;
    gap: 10px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  .batch-field-title {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 8px;
    align-items: baseline;
    min-width: 0;
  }

  .batch-field-name {
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .batch-field-hint {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .batch-control {
    width: 100%;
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

  .merch-card.is-selectable {
    cursor: pointer;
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

  .theme-tag {
    padding: 2px 8px;
    font-size: 11px;
    color: #8a6a2f;
    background: #fbf3df;
    border-radius: 999px;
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

  @media (width <= 800px) {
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

    .merch-list-card {
      min-height: auto;
      padding: 14px 10px 12px;
    }

    .list-toolbar {
      gap: 4px;
      min-height: 0;
      padding: 0;
      margin-bottom: 10px;
    }

    .filter-batch {
      width: 100%;
    }

    .list-hint {
      display: none;
    }

    .list-toolbar-right {
      justify-content: flex-start;
    }

    .batch-toolbar {
      flex-wrap: wrap;
      height: auto;
      padding: 4px 8px;
      border-radius: 12px;
    }

    .merch-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }

    .merch-check {
      top: 7px;
      left: 7px;
      width: 22px;
      height: 22px;
      font-size: 13px;
    }

    .merch-card:hover {
      border-color: var(--art-gray-200);
      box-shadow: none;
      transform: none;
    }

    .merch-card.is-selected,
    .merch-card.is-selected:hover {
      border-color: var(--el-color-primary);
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--el-color-primary) 45%, transparent);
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
