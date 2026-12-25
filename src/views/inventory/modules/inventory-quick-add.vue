<!-- 快捷入库：从周边列表里选一款，只填数量 -->
<template>
  <ElDialog
    v-model="visible"
    title="快速入库"
    width="min(880px, 94vw)"
    align-center
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <template v-if="store.merchItems.length">
      <div class="quick-toolbar">
        <ElInput
          v-model="keyword"
          clearable
          placeholder="搜索周边名称 / IP / 角色"
          :prefix-icon="Search"
        />
        <span class="quick-tip">先选周边，再填入库数量</span>
      </div>

      <div v-if="filteredItems.length" class="quick-list">
        <button
          v-for="item in filteredItems"
          :key="item.id"
          type="button"
          class="quick-item"
          :class="{ 'is-selected': item.id === selectedId }"
          @click="selectItem(item.id)"
        >
          <span
            class="quick-cover"
            :style="{ background: getCategoryMeta(item.category).gradient }"
          >
            <span class="quick-emoji">{{ getCategoryMeta(item.category).emoji }}</span>
            <img
              v-if="item.imageUrl"
              :key="item.imageUrl"
              :src="item.imageUrl"
              :alt="item.name"
              loading="lazy"
              @error="handleImageError"
            />
            <span v-if="item.id === selectedId" class="quick-check">✓</span>
          </span>
          <span class="quick-name" :title="item.name">{{ item.name }}</span>
          <span class="quick-meta">{{ item.ip }} · {{ item.category }}</span>
          <span class="quick-stock">当前库存 {{ item.stock }} 件</span>
        </button>
      </div>
      <ElEmpty v-else description="没有找到匹配的周边" :image-size="72" />
    </template>

    <ElEmpty
      v-else
      :description="
        hasAuth('merch:add')
          ? '还没有周边档案，请先新增一个周边再来入库'
          : '还没有周边档案，请联系管理员新增'
      "
      :image-size="96"
    >
      <ElButton v-if="hasAuth('merch:add')" type="primary" @click="goCreate">去新增周边</ElButton>
    </ElEmpty>

    <template #footer>
      <div class="quick-footer">
        <div class="quick-picked">
          <template v-if="selectedItem">
            <span class="picked-name">{{ selectedItem.name }}</span>
            <span class="picked-stock">
              当前 {{ selectedItem.stock }} 件 → 入库后 {{ selectedItem.stock + safeQuantity }} 件
            </span>
          </template>
          <span v-else class="picked-empty">请先在上方选择一款周边</span>
        </div>

        <div class="quick-actions">
          <label class="qty-label" for="quick-stock-qty">入库数量</label>
          <ElInputNumber
            id="quick-stock-qty"
            v-model="quantity"
            :min="1"
            :max="99999"
            :precision="0"
            :step="1"
            controls-position="right"
            class="quick-qty"
          />
          <ElButton @click="visible = false">取消</ElButton>
          <ElButton
            type="primary"
            :loading="submitting"
            :disabled="!selectedItem"
            @click="handleConfirm"
          >
            确认入库
          </ElButton>
        </div>
      </div>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { Search } from '@element-plus/icons-vue'
  import { ElMessage } from 'element-plus'
  import type { InventoryItem } from '@/types/inventory'
  import { getCategoryMeta } from '@/config/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'

  defineOptions({ name: 'InventoryQuickAdd' })

  interface Props {
    modelValue: boolean
  }

  const props = defineProps<Props>()
  const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void
    (e: 'create'): void
    (e: 'saved', item: InventoryItem): void
  }>()

  const store = useInventoryStore()
  const { hasAuth } = useAuth()
  const visible = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value)
  })

  const keyword = ref('')
  const selectedId = ref<number | null>(null)
  const quantity = ref(1)
  const submitting = ref(false)

  const filteredItems = computed(() => {
    const kw = keyword.value.trim().toLowerCase()
    if (!kw) return store.merchItems
    return store.merchItems.filter((item) =>
      `${item.name} ${item.sku} ${item.ip} ${item.role} ${item.category}`.toLowerCase().includes(kw)
    )
  })

  const selectedItem = computed<InventoryItem | undefined>(() =>
    store.merchItems.find((item) => item.id === selectedId.value)
  )
  const safeQuantity = computed(() => Math.max(1, Number(quantity.value) || 1))

  watch(
    () => props.modelValue,
    (open) => {
      if (open) {
        keyword.value = ''
        selectedId.value = null
        quantity.value = 1
        submitting.value = false
      }
    }
  )

  const selectItem = (id: number) => {
    selectedId.value = id
  }

  const handleImageError = (event: Event) => {
    ;(event.target as HTMLImageElement).style.display = 'none'
  }

  const goCreate = () => {
    visible.value = false
    emit('create')
  }

  const handleConfirm = async () => {
    if (!selectedItem.value || submitting.value) return
    const qty = Number(quantity.value)
    if (!Number.isInteger(qty) || qty < 1) {
      ElMessage.warning('请填写正确的入库数量')
      return
    }
    submitting.value = true
    try {
      const saved = await store.addStock(selectedItem.value.id, qty)
      emit('saved', saved)
      ElMessage.success(`「${saved.name}」已入库 ${qty} 件，当前库存 ${saved.stock} 件`)
      visible.value = false
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '入库失败，请稍后重试')
    } finally {
      submitting.value = false
    }
  }
</script>

<style scoped>
  .quick-toolbar {
    display: flex;
    gap: 12px;
    align-items: center;
    margin-bottom: 14px;
  }

  .quick-toolbar :deep(.el-input) {
    max-width: 380px;
  }

  .quick-tip {
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .quick-list {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    max-height: 54vh;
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
    object-fit: cover;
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
    display: -webkit-box;
    min-height: 36px;
    margin-top: 8px;
    overflow: hidden;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--art-gray-800);
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .quick-meta {
    margin-top: 4px;
    overflow: hidden;
    font-size: 11px;
    color: var(--art-gray-500);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .quick-stock {
    margin-top: 2px;
    font-size: 11px;
    color: var(--art-gray-400);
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

  @media (width <= 720px) {
    .quick-toolbar {
      flex-direction: column;
      align-items: stretch;
    }

    .quick-toolbar :deep(.el-input) {
      max-width: none;
    }

    .quick-list {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      max-height: 44vh;
    }

    .quick-footer {
      justify-content: flex-start;
    }
  }
</style>
