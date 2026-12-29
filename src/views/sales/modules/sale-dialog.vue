<!-- 记录售出弹窗：成交单价 / 数量 / 渠道 / 买家，确认后自动扣减库存 -->
<template>
  <ElDialog
    v-model="visible"
    title="记录售出"
    width="min(620px, 94vw)"
    align-center
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <div v-if="selectedItem" class="sale-product">
      <div class="product-cover">
        <span class="product-emoji">{{ getCategoryMeta(selectedItem.category).emoji }}</span>
        <img
          v-if="selectedItem.imageUrl"
          :key="selectedItem.imageUrl"
          :src="selectedItem.imageUrl"
          :alt="selectedItem.name"
          data-preview-image
          @error="handleImageError"
        />
      </div>
      <div class="product-info">
        <div class="product-name" :title="selectedItem.name">{{ selectedItem.name }}</div>
        <div class="product-sku">{{ selectedItem.sku }}</div>
        <div class="product-meta">
          当前库存 {{ selectedItem.stock }} 件 · 管理价格（成本）{{
            formatMoney(selectedItem.price)
          }}
        </div>
      </div>
    </div>

    <ElForm label-position="top" class="sale-form">
      <div class="form-grid">
        <ElFormItem v-if="!item" label="售出商品" class="span-2" required>
          <ElSelect
            v-model="form.inventoryItemId"
            filterable
            placeholder="搜索并选择要售出的周边"
            style="width: 100%"
            @change="handleItemChange"
          >
            <ElOption
              v-for="option in selectableItems"
              :key="option.id"
              :label="`${option.name}（库存 ${option.stock} 件）`"
              :value="option.id"
            />
          </ElSelect>
        </ElFormItem>

        <ElFormItem label="售出数量" required>
          <ElInputNumber
            v-model="form.quantity"
            :min="1"
            :max="selectedItem?.stock ?? 99999"
            :precision="0"
            :step="1"
            controls-position="right"
            style="width: 100%"
          />
        </ElFormItem>

        <ElFormItem label="成交单价（元）" required>
          <ElInputNumber
            v-model="form.unitPrice"
            :min="0"
            :precision="2"
            :step="1"
            controls-position="right"
            style="width: 100%"
          />
        </ElFormItem>

        <ElFormItem label="售出时间" required>
          <ElDatePicker
            v-model="form.soldAt"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            placeholder="选择售出时间"
            style="width: 100%"
          />
        </ElFormItem>

        <ElFormItem label="销售渠道">
          <ElSelect
            v-model="form.channel"
            filterable
            allow-create
            default-first-option
            clearable
            placeholder="选择或输入渠道"
            style="width: 100%"
          >
            <ElOption
              v-for="channel in SALE_CHANNELS"
              :key="channel"
              :label="channel"
              :value="channel"
            />
          </ElSelect>
        </ElFormItem>

        <ElFormItem label="买家 / 订单号">
          <ElInput v-model="form.buyer" maxlength="60" placeholder="选填，例如昵称或订单号" />
        </ElFormItem>

        <ElFormItem label="备注" class="span-2">
          <ElInput
            v-model="form.note"
            type="textarea"
            :rows="2"
            maxlength="200"
            show-word-limit
            placeholder="选填，例如：包邮 / 面交 / 已发货"
          />
        </ElFormItem>
      </div>
    </ElForm>

    <div v-if="selectedItem" class="sale-result">
      <div>
        <span class="result-label">库存变化</span>
        <span class="result-value">
          {{ selectedItem.stock }} 件 → {{ Math.max(0, selectedItem.stock - safeQuantity) }} 件
        </span>
      </div>
      <div class="result-figures">
        <div>
          <span class="result-label">成交总额</span>
          <strong class="result-total">{{ formatMoney(totalAmount) }}</strong>
        </div>
        <div>
          <span class="result-label">成本</span>
          <span class="result-cost">{{ formatMoney(totalCost) }}</span>
        </div>
        <div>
          <span class="result-label">预计利润</span>
          <strong class="result-profit" :class="{ 'is-loss': estimatedProfit < 0 }">
            {{ formatMoney(estimatedProfit) }}
          </strong>
        </div>
      </div>
    </div>

    <template #footer>
      <ElButton @click="visible = false">取消</ElButton>
      <ElButton
        type="primary"
        :loading="submitting"
        :disabled="!selectedItem || !safeQuantity"
        @click="handleSubmit"
      >
        确认售出
      </ElButton>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElMessage } from 'element-plus'
  import { createSale } from '@/api/sales'
  import type { InventoryItem } from '@/types/inventory'
  import type { SaleRecord } from '@/types/sales'
  import { getCategoryMeta } from '@/config/inventory'
  import { SALE_CHANNELS } from '@/config/sales'
  import { formatMoney } from '@/utils/inventory'

  defineOptions({ name: 'SaleDialog' })

  interface Props {
    modelValue: boolean
    /** 指定商品时固定售出该商品；不传时在弹窗内选择可售商品 */
    item?: InventoryItem | null
    /** 可售商品列表（库存 > 0） */
    items?: InventoryItem[]
  }

  const props = withDefaults(defineProps<Props>(), {
    item: null,
    items: () => []
  })

  const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void
    (e: 'saved', sale: SaleRecord): void
  }>()

  const visible = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value)
  })

  const submitting = ref(false)

  const form = reactive<{
    inventoryItemId: number | null
    quantity: number
    unitPrice: number
    soldAt: string
    channel: string
    buyer: string
    note: string
  }>({
    inventoryItemId: null,
    quantity: 1,
    unitPrice: 0,
    soldAt: '',
    channel: '',
    buyer: '',
    note: ''
  })

  const selectableItems = computed(() =>
    props.item ? [props.item] : props.items.filter((item) => item.stock > 0)
  )

  const selectedItem = computed<InventoryItem | null>(() => {
    if (props.item) return props.item
    return props.items.find((item) => item.id === form.inventoryItemId) ?? null
  })

  const safeQuantity = computed(() => {
    const quantity = Number(form.quantity) || 0
    if (quantity < 0) return 0
    return Math.min(quantity, selectedItem.value?.stock ?? 0)
  })

  const totalAmount = computed(() => {
    const unitPrice = Number(form.unitPrice) || 0
    return Math.round(unitPrice * safeQuantity.value * 100) / 100
  })

  const totalCost = computed(() => {
    const unitCost = Number(selectedItem.value?.price) || 0
    return Math.round(unitCost * safeQuantity.value * 100) / 100
  })

  const estimatedProfit = computed(
    () => Math.round((totalAmount.value - totalCost.value) * 100) / 100
  )

  const formatNow = () => {
    const d = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  }

  const initForm = () => {
    const target = props.item ?? null
    form.inventoryItemId = target?.id ?? null
    form.quantity = 1
    form.unitPrice = target?.price ?? 0
    form.soldAt = formatNow()
    form.channel = ''
    form.buyer = ''
    form.note = ''
  }

  const handleItemChange = (id: number) => {
    const target = props.items.find((item) => item.id === id)
    if (target) {
      form.unitPrice = target.price
      if (form.quantity > target.stock) form.quantity = target.stock
    }
  }

  watch(
    () => props.modelValue,
    (value) => {
      if (value) initForm()
    }
  )

  watch(
    () => props.item,
    () => {
      if (props.modelValue) initForm()
    }
  )

  const handleImageError = (event: Event) => {
    ;(event.target as HTMLImageElement).style.display = 'none'
  }

  const handleSubmit = async () => {
    if (submitting.value) return
    const target = selectedItem.value
    if (!target) {
      ElMessage.warning('请选择要售出的商品')
      return
    }
    if (!form.quantity || form.quantity < 1) {
      ElMessage.warning('售出数量至少为 1')
      return
    }
    if (form.quantity > target.stock) {
      ElMessage.warning(`库存不足，当前可售 ${target.stock} 件`)
      return
    }
    if (form.unitPrice == null || form.unitPrice < 0) {
      ElMessage.warning('请输入正确的成交单价')
      return
    }
    if (!form.soldAt) {
      ElMessage.warning('请选择售出时间')
      return
    }

    const localDate = new Date(form.soldAt.replace(' ', 'T'))
    if (Number.isNaN(localDate.getTime())) {
      ElMessage.warning('售出时间格式不正确')
      return
    }

    submitting.value = true
    try {
      const saved = await createSale({
        inventoryItemId: target.id,
        quantity: form.quantity,
        unitPrice: form.unitPrice,
        channel: form.channel.trim(),
        buyer: form.buyer.trim(),
        note: form.note.trim(),
        soldAt: localDate.toISOString()
      })
      ElMessage.success(
        `已记录售出「${target.name}」×${saved.quantity}，成交总额 ${formatMoney(saved.totalAmount)}`
      )
      visible.value = false
      emit('saved', saved)
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '记录售出失败，请稍后重试')
    } finally {
      submitting.value = false
    }
  }
</script>

<style scoped>
  .sale-product {
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 12px;
    margin-bottom: 16px;
    background: var(--art-gray-50);
    border: 1px solid var(--art-gray-200);
    border-radius: 12px;
  }

  .product-cover {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    overflow: hidden;
    font-size: 28px;
    background: var(--default-box-color);
    border: 1px solid var(--art-gray-200);
    border-radius: 10px;
  }

  .product-emoji {
    line-height: 1;
    opacity: 0.9;
  }

  .product-cover img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .product-info {
    min-width: 0;
  }

  .product-name {
    overflow: hidden;
    font-size: 14px;
    font-weight: 600;
    color: var(--art-gray-900);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .product-sku {
    margin-top: 4px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .product-meta {
    margin-top: 4px;
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .sale-form :deep(.el-form-item) {
    margin-bottom: 14px;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 14px;
  }

  .span-2 {
    grid-column: span 2;
  }

  .sale-result {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
    align-items: center;
    justify-content: space-between;
    padding: 12px 14px;
    background: color-mix(in srgb, var(--el-color-primary) 6%, var(--default-box-color));
    border: 1px solid color-mix(in srgb, var(--el-color-primary) 18%, var(--art-gray-200));
    border-radius: 10px;
  }

  .result-label {
    margin-right: 8px;
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .result-value {
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .result-figures {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 18px;
    align-items: baseline;
  }

  .result-total {
    font-size: 16px;
    font-weight: 700;
    color: var(--el-color-primary);
  }

  .result-cost {
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-700);
  }

  .result-profit {
    font-size: 16px;
    font-weight: 700;
    color: #18a378;
  }

  .result-profit.is-loss {
    color: #e56060;
  }

  @media (width <= 560px) {
    .form-grid {
      grid-template-columns: 1fr;
    }

    .span-2 {
      grid-column: auto;
    }
  }
</style>
