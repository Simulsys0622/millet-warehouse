<!-- 添加收藏：从周边列表里筛选并选一款，填写数量和备注 -->
<template>
  <ElDialog
    v-model="visible"
    title="添加收藏"
    width="min(1080px, 96vw)"
    align-center
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <template v-if="store.merchItems.length">
      <div class="quick-toolbar">
        <ElInput
          v-model="filters.keyword"
          class="quick-keyword"
          clearable
          placeholder="搜索周边名称 / SKU / IP / 角色 / 款型"
          :prefix-icon="Search"
        />
        <ElSelect v-model="filters.ip" class="quick-select" clearable placeholder="全部 IP">
          <ElOption v-for="ip in store.ips" :key="ip.id" :label="ip.name" :value="ip.name" />
        </ElSelect>
        <ElSelect
          v-model="filters.role"
          class="quick-select"
          clearable
          filterable
          placeholder="全部角色"
        >
          <ElOption v-for="role in roleOptions" :key="role" :label="role" :value="role" />
        </ElSelect>
        <ElCascader
          v-model="filters.category"
          class="quick-select"
          :options="categoryOptions"
          :props="{ emitPath: false, expandTrigger: 'hover' }"
          clearable
          filterable
          placeholder="全部品类"
          @change="handleCategoryChange"
        />
        <ElSelect
          v-model="filters.series"
          class="quick-select"
          clearable
          filterable
          placeholder="全部款型"
        >
          <ElOption
            v-for="item in seriesOptions"
            :key="item.id"
            :label="item.name"
            :value="item.name"
          />
        </ElSelect>
        <ElButton v-if="hasActiveFilters" link type="primary" @click="resetFilters"
          >重置筛选</ElButton
        >
      </div>

      <div class="quick-summary">
        <div class="quick-summary-left">
          <span>共 {{ filteredItems.length }} 款周边</span>
          <span v-if="selectedIds.length" class="quick-selected-count"
            >已选 {{ selectedIds.length }} 款</span
          >
        </div>
        <div class="quick-summary-actions">
          <ElButton
            v-if="filteredItems.length"
            link
            type="primary"
            size="small"
            @click="selectAllFiltered"
            >全选当前结果</ElButton
          >
          <ElButton v-if="selectedIds.length" link size="small" @click="clearSelection"
            >清空已选</ElButton
          >
          <span class="quick-tip">可多选（最多 200 款），统一数量和备注后批量添加</span>
        </div>
      </div>

      <div v-if="filteredItems.length" class="quick-list">
        <button
          v-for="item in filteredItems"
          :key="item.id"
          type="button"
          class="quick-item"
          :class="{ 'is-selected': isSelected(item.id) }"
          :aria-pressed="isSelected(item.id)"
          @click="toggleItem(item.id)"
        >
          <span class="quick-cover">
            <span class="quick-emoji">{{ getCategoryMeta(item.category).emoji }}</span>
            <img
              v-if="item.imageUrl"
              :key="item.imageUrl"
              :src="item.imageUrl"
              :alt="item.name"
              loading="lazy"
              @error="handleImageError"
            />
            <span v-if="isSelected(item.id)" class="quick-check">✓</span>
          </span>
          <span class="quick-name" :title="item.name">{{ item.name }}</span>
          <span class="quick-info-line">
            <span class="quick-meta">{{ item.ip }} · {{ item.category }}</span>
            <span class="quick-info-dot">·</span>
            <span class="quick-extra">{{ item.series || item.role || item.sku }}</span>
          </span>
          <span class="quick-stock">我的库存 {{ myQuantities[item.id] ?? 0 }} 件</span>
        </button>
      </div>
      <ElEmpty v-else description="没有找到匹配的周边" :image-size="72">
        <ElButton v-if="hasActiveFilters" @click="resetFilters">重置筛选</ElButton>
      </ElEmpty>
    </template>

    <ElEmpty
      v-else
      :description="
        hasAuth('merch:add')
          ? '还没有周边档案，请先新增一个周边再来添加收藏'
          : '还没有周边档案，请联系管理员新增'
      "
      :image-size="96"
    >
      <ElButton v-if="hasAuth('merch:add')" type="primary" @click="goCreate">去新增周边</ElButton>
    </ElEmpty>

    <template #footer>
      <div class="quick-footer">
        <div class="quick-picked">
          <template v-if="selectedItems.length">
            <span class="picked-name">已选 {{ selectedItems.length }} 款</span>
            <span class="picked-stock">
              每款 +{{ safeQuantity }} 件，共添加 {{ selectedItems.length * safeQuantity }} 件
            </span>
          </template>
          <span v-else class="picked-empty">请在上方选择一款或多款周边</span>
        </div>

        <div class="quick-actions">
          <label class="qty-label" for="collection-qty">每款数量</label>
          <ElInputNumber
            id="collection-qty"
            v-model="quantity"
            :min="1"
            :max="99999"
            :precision="0"
            :step="1"
            controls-position="right"
            class="quick-qty"
          />
          <ElInput
            v-model="note"
            class="quick-note"
            maxlength="200"
            clearable
            placeholder="备注（选填，所有选中商品共用）"
          />
          <ElButton @click="visible = false">关闭</ElButton>
          <ElButton
            type="primary"
            :loading="submitting"
            :disabled="!selectedItems.length"
            @click="handleConfirm"
          >
            {{ selectedItems.length ? `批量添加（${selectedItems.length}）` : '批量添加' }}
          </ElButton>
        </div>
      </div>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { Search } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { addCollectionItems, fetchCollectionQuantities } from '@/api/collection'
  import { buildCategoryCascaderOptions, getCategoryMeta } from '@/config/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'

  defineOptions({ name: 'CollectionQuickAdd' })

  interface Props {
    modelValue: boolean
  }

  const props = defineProps<Props>()
  const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void
    (e: 'create'): void
    (e: 'saved'): void
  }>()

  const store = useInventoryStore()
  const { hasAuth } = useAuth()
  const visible = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value)
  })

  const filters = reactive({
    keyword: '',
    ip: '',
    role: '',
    category: '',
    series: ''
  })
  const categoryOptions = computed(() => buildCategoryCascaderOptions(store.categories))
  const seriesOptions = computed(() => {
    if (!filters.category) return store.series
    const names = new Set(
      store.merchItems
        .filter((item) => item.category === filters.category && item.series)
        .map((item) => item.series as string)
    )
    return store.series.filter((item) => names.has(item.name))
  })
  const handleCategoryChange = () => {
    if (filters.series && !seriesOptions.value.some((item) => item.name === filters.series)) {
      filters.series = ''
    }
  }
  const selectedIds = ref<number[]>([])
  const myQuantities = ref<Record<number, number>>({})
  const quantity = ref(1)
  const note = ref('')
  const submitting = ref(false)

  const loadMyQuantities = async () => {
    try {
      const rows = await fetchCollectionQuantities()
      myQuantities.value = Object.fromEntries(
        rows.map((row) => [row.inventoryItemId, row.quantity])
      )
    } catch {
      myQuantities.value = {}
    }
  }

  const hasActiveFilters = computed(
    () =>
      !!(filters.keyword.trim() || filters.ip || filters.role || filters.category || filters.series)
  )

  const roleOptions = computed(() => {
    const currentIp = store.ips.find((ip) => ip.name === filters.ip)
    const list = currentIp
      ? store.characters.filter((item) => item.ipId === currentIp.id)
      : store.characters
    return [...new Set(list.map((item) => item.name))]
  })

  watch(
    () => filters.ip,
    () => {
      if (filters.role && !roleOptions.value.includes(filters.role)) filters.role = ''
    }
  )

  const filteredItems = computed(() => {
    const kw = filters.keyword.trim().toLowerCase()
    return store.merchItems.filter((item) => {
      if (filters.ip && item.ip !== filters.ip) return false
      if (filters.category && item.category !== filters.category) return false
      if (filters.series && (item.series || '') !== filters.series) return false
      if (filters.role) {
        const roles = (item.role || '')
          .split(' / ')
          .map((role) => role.trim())
          .filter(Boolean)
        if (!roles.includes(filters.role)) return false
      }
      if (kw) {
        const haystack =
          `${item.name} ${item.sku} ${item.ip} ${item.role} ${item.category} ${item.series || ''} ${item.theme || ''}`.toLowerCase()
        if (!haystack.includes(kw)) return false
      }
      return true
    })
  })

  const selectedItems = computed(() => {
    const ids = new Set(selectedIds.value)
    return store.merchItems.filter((item) => ids.has(item.id))
  })
  const safeQuantity = computed(() => Math.max(1, Number(quantity.value) || 1))
  const MAX_BATCH_SELECTION = 200
  const isSelected = (id: number) => selectedIds.value.includes(id)

  const toggleItem = (id: number) => {
    if (selectedIds.value.includes(id)) {
      selectedIds.value = selectedIds.value.filter((itemId) => itemId !== id)
    } else {
      if (selectedIds.value.length >= MAX_BATCH_SELECTION) {
        ElMessage.warning(`一次最多选择 ${MAX_BATCH_SELECTION} 款商品`)
        return
      }
      selectedIds.value = [...selectedIds.value, id]
    }
  }

  const selectAllFiltered = () => {
    const merged = new Set(selectedIds.value)
    for (const item of filteredItems.value) merged.add(item.id)
    if (merged.size > MAX_BATCH_SELECTION) {
      ElMessage.warning(`一次最多选择 ${MAX_BATCH_SELECTION} 款商品，请先筛选后再全选`)
      return
    }
    selectedIds.value = [...merged]
  }

  const clearSelection = () => {
    selectedIds.value = []
  }

  const resetFilters = () => {
    filters.keyword = ''
    filters.ip = ''
    filters.role = ''
    filters.category = ''
    filters.series = ''
  }

  watch(
    () => props.modelValue,
    (open) => {
      if (open) {
        resetFilters()
        selectedIds.value = []
        quantity.value = 1
        note.value = ''
        submitting.value = false
        void Promise.all([
          store.fetchMerchItems(),
          store.fetchDictionaries(),
          loadMyQuantities()
        ]).catch(() => undefined)
      }
    }
  )

  const handleImageError = (event: Event) => {
    ;(event.target as HTMLImageElement).style.display = 'none'
  }

  const goCreate = () => {
    visible.value = false
    emit('create')
  }

  const handleConfirm = async () => {
    if (!selectedItems.value.length || submitting.value) return
    const qty = Number(quantity.value)
    if (!Number.isInteger(qty) || qty < 1) {
      ElMessage.warning('请填写正确的数量')
      return
    }
    const ids = selectedItems.value.map((item) => item.id)
    const trimmedNote = note.value.trim()
    try {
      await ElMessageBox.confirm(
        `确定为已选中的 ${ids.length} 款商品各添加 ${qty} 件${
          trimmedNote ? `，并统一备注「${trimmedNote}」` : ''
        }吗？`,
        '确认批量添加',
        {
          confirmButtonText: '确认添加',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
    } catch {
      return
    }
    submitting.value = true
    try {
      const saved = await addCollectionItems({ ids, quantity: qty, note: trimmedNote })
      ElMessage.success(`已为 ${saved.length} 款商品各添加 ${qty} 件`)
      emit('saved')
      selectedIds.value = []
      quantity.value = 1
      note.value = ''
      void loadMyQuantities()
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '添加收藏失败，请稍后重试')
    } finally {
      submitting.value = false
    }
  }
</script>

<style scoped>
  .quick-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    margin-bottom: 12px;
  }

  .quick-keyword {
    width: 270px;
  }

  .quick-select {
    width: 140px;
  }

  .quick-summary {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
    font-size: 12px;
    color: var(--art-gray-600);
  }

  .quick-summary-left,
  .quick-summary-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 10px;
    align-items: center;
  }

  .quick-selected-count {
    padding: 1px 8px;
    font-weight: 600;
    color: var(--el-color-primary);
    background: color-mix(in srgb, var(--el-color-primary) 12%, transparent);
    border-radius: 999px;
  }

  .quick-summary-actions :deep(.el-button + .el-button) {
    margin-left: 0;
  }

  .quick-tip {
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .quick-list {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    max-height: 48vh;
    padding: 2px 4px 4px 2px;
    overflow-y: auto;
  }

  .quick-item {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    padding: 10px;
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
    background: var(--el-bg-color);
    border: 1px solid var(--art-gray-200);
    border-radius: 12px;
    transition:
      border-color 0.18s ease,
      box-shadow 0.18s ease,
      transform 0.18s ease;
  }

  .quick-item:hover {
    border-color: var(--el-color-primary-light-5);
    transform: translateY(-1px);
  }

  .quick-item.is-selected {
    background: color-mix(in srgb, var(--el-color-primary) 5%, var(--el-bg-color));
    border-color: var(--el-color-primary);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--el-color-primary) 18%, transparent);
  }

  .quick-cover {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    aspect-ratio: 1 / 1;
    overflow: hidden;
    border-radius: 10px;
  }

  .quick-emoji {
    font-size: 32px;
  }

  .quick-cover img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .quick-check {
    position: absolute;
    top: 6px;
    right: 6px;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    font-size: 12px;
    font-weight: 700;
    color: #fff;
    background: var(--el-color-primary);
    border-radius: 50%;
  }

  .quick-name {
    margin-top: 8px;
    overflow: hidden;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--art-gray-800);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .quick-info-line {
    display: flex;
    gap: 4px;
    align-items: center;
    min-width: 0;
    margin-top: 4px;
    overflow: hidden;
    font-size: 12px;
    line-height: 18px;
    color: var(--art-gray-500);
    white-space: nowrap;
  }

  .quick-meta,
  .quick-extra {
    min-width: 0;
    overflow: hidden;
    color: inherit;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .quick-meta {
    flex: none;
  }

  .quick-extra {
    flex: 1;
  }

  .quick-info-dot {
    flex: none;
    color: inherit;
    opacity: 0.6;
  }

  .quick-stock {
    display: block;
    flex: none;
    margin-top: 2px;
    font-size: 12px;
    line-height: 18px;
    color: var(--art-gray-500);
  }

  .quick-footer {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
  }

  .quick-picked {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 8px;
    align-items: center;
    min-width: 180px;
    font-size: 12px;
    text-align: left;
  }

  .picked-name {
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .picked-stock,
  .picked-empty {
    color: var(--art-gray-500);
  }

  .quick-actions {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: flex-end;
  }

  .quick-actions :deep(.el-button + .el-button) {
    margin-left: 0;
  }

  .qty-label {
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .quick-qty {
    width: 112px;
  }

  .quick-note {
    width: 200px;
  }

  @media (width <= 720px) {
    .quick-toolbar {
      flex-direction: column;
      align-items: stretch;
    }

    .quick-keyword,
    .quick-select {
      width: 100%;
    }

    .quick-list {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      max-height: 44vh;
    }

    .quick-footer {
      justify-content: flex-start;
    }

    .quick-actions {
      justify-content: flex-start;
    }

    .quick-note {
      flex: 1 1 100%;
      width: 100%;
    }
  }
</style>
