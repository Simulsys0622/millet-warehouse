<!-- 库存商品新增 / 编辑弹窗 -->
<template>
  <ElDialog
    v-model="visible"
    :title="mode === 'edit' ? '编辑周边' : '新增周边'"
    width="min(680px, 94vw)"
    align-center
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <ElForm ref="formRef" :model="form" :rules="rules" label-position="top" class="inventory-form">
      <div class="form-grid">
        <ElFormItem label="商品名称" prop="name" class="span-2">
          <ElInput
            v-model="form.name"
            maxlength="40"
            show-word-limit
            placeholder="例如：今汐 · 岁主共鸣者徽章套组"
          />
        </ElFormItem>

        <ElFormItem label="图片链接" prop="imageUrl" class="span-2">
          <ElInput
            v-model="form.imageUrl"
            clearable
            maxlength="500"
            placeholder="选填，https://... 图片地址；不填则用品类默认图标"
          />
        </ElFormItem>

        <ElFormItem label="SKU 编码" prop="sku">
          <ElInput v-model="form.sku" maxlength="24" placeholder="例如：WW-BJ-005" />
        </ElFormItem>

        <ElFormItem label="所属 IP / 作品" prop="ip">
          <ElSelect
            v-model="form.ip"
            filterable
            allow-create
            default-first-option
            placeholder="选择或输入 IP 作品"
            style="width: 100%"
          >
            <ElOption v-for="ip in store.ips" :key="ip.id" :label="ip.name" :value="ip.name" />
          </ElSelect>
        </ElFormItem>

        <ElFormItem label="角色">
          <ElInput
            v-model="form.role"
            maxlength="40"
            placeholder="例如：今汐（多个角色可用 / 分隔）"
          />
        </ElFormItem>

        <ElFormItem label="品类" prop="category">
          <ElSelect v-model="form.category" placeholder="选择品类" style="width: 100%">
            <ElOptionGroup
              v-for="group in INVENTORY_CATEGORY_GROUPS"
              :key="group.label"
              :label="group.label"
            >
              <ElOption v-for="item in group.children" :key="item" :label="item" :value="item">
                <span class="category-option">
                  <span
                    class="category-emoji"
                    :style="{ background: getCategoryMeta(item).gradient }"
                    >{{ getCategoryMeta(item).emoji }}</span
                  >
                  {{ item }}
                </span>
              </ElOption>
            </ElOptionGroup>
          </ElSelect>
        </ElFormItem>

        <ElFormItem label="售价（元）" prop="price">
          <ElInputNumber
            v-model="form.price"
            :min="0"
            :precision="2"
            :step="1"
            controls-position="right"
            style="width: 100%"
          />
        </ElFormItem>

        <ElFormItem label="库存数量" prop="stock">
          <ElInputNumber
            v-model="form.stock"
            :min="0"
            :precision="0"
            :step="1"
            controls-position="right"
            style="width: 100%"
          />
          <p class="field-hint">当前先直接维护库存，后续接入出入库后由流水自动变更</p>
        </ElFormItem>

        <ElFormItem label="存放库位" prop="location">
          <ElSelect v-model="form.location" placeholder="选择库位" style="width: 100%">
            <ElOption
              v-for="loc in INVENTORY_LOCATIONS"
              :key="loc.code"
              :label="`${loc.code} · ${loc.name}`"
              :value="loc.code"
            />
          </ElSelect>
        </ElFormItem>

        <ElFormItem label="销售状态" prop="status">
          <ElRadioGroup v-model="form.status">
            <ElRadio value="on_sale">在售</ElRadio>
            <ElRadio value="off_shelf">已停售</ElRadio>
          </ElRadioGroup>
        </ElFormItem>

        <ElFormItem label="备注" class="span-2">
          <ElInput
            v-model="form.note"
            type="textarea"
            :rows="2"
            maxlength="80"
            show-word-limit
            placeholder="选填，例如：限定款 / 补货重点 / 包装说明"
          />
        </ElFormItem>
      </div>
    </ElForm>

    <template #footer>
      <div class="dialog-footer">
        <ElButton @click="visible = false">取消</ElButton>
        <ElButton type="primary" :loading="submitting" @click="handleSubmit">
          {{ mode === 'edit' ? '保存修改' : '确认新增' }}
        </ElButton>
      </div>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
  import type { InventoryForm, InventoryItem } from '@/types/inventory'
  import {
    INVENTORY_CATEGORY_GROUPS,
    INVENTORY_LOCATIONS,
    getCategoryMeta
  } from '@/config/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'

  defineOptions({ name: 'InventoryDialog' })

  interface Props {
    modelValue: boolean
    mode: 'add' | 'edit'
    item?: InventoryItem | null
  }

  const props = withDefaults(defineProps<Props>(), {
    item: null
  })

  const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void
    (e: 'saved', item: InventoryItem): void
  }>()

  const store = useInventoryStore()
  const visible = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value)
  })

  const formRef = ref<FormInstance>()
  const submitting = ref(false)

  const createDefaultForm = (): InventoryForm => ({
    sku: '',
    name: '',
    imageUrl: '',
    ip: '',
    role: '',
    category: '头像吧唧',
    price: 0,
    stock: 0,
    location: INVENTORY_LOCATIONS[0]?.code || 'A-01',
    status: 'on_sale',
    note: ''
  })

  const form = reactive<InventoryForm>(createDefaultForm())

  const rules: FormRules = {
    name: [
      { required: true, message: '请输入商品名称', trigger: 'blur' },
      { min: 2, max: 40, message: '商品名称长度需在 2–40 个字符之间', trigger: 'blur' }
    ],
    sku: [
      { required: true, message: '请输入 SKU 编码', trigger: 'blur' },
      {
        pattern: /^[A-Za-z0-9-]{3,24}$/,
        message: '仅支持 3–24 位字母、数字和短横线',
        trigger: 'blur'
      }
    ],
    ip: [{ required: true, message: '请选择或输入所属 IP', trigger: 'change' }],
    imageUrl: [
      {
        pattern: /^(https?:\/\/|\/)\S*$/i,
        message: '图片链接需以 http://、https:// 或 / 开头',
        trigger: 'blur'
      }
    ],
    category: [{ required: true, message: '请选择品类', trigger: 'change' }],
    location: [{ required: true, message: '请选择存放库位', trigger: 'change' }],
    status: [{ required: true, message: '请选择销售状态', trigger: 'change' }]
  }

  const initForm = () => {
    if (props.mode === 'edit' && props.item) {
      Object.assign(form, {
        sku: props.item.sku,
        name: props.item.name,
        imageUrl: props.item.imageUrl || '',
        ip: props.item.ip,
        role: props.item.role,
        category: props.item.category,
        price: props.item.price,
        stock: props.item.stock,
        location: props.item.location,
        status: props.item.status,
        note: props.item.note
      })
    } else {
      Object.assign(form, createDefaultForm())
    }
    nextTick(() => formRef.value?.clearValidate())
  }

  watch(
    () => props.modelValue,
    (open) => {
      if (open) initForm()
    }
  )

  const handleSubmit = async () => {
    if (!formRef.value || submitting.value) return
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return

    submitting.value = true
    try {
      const payload: InventoryForm = {
        sku: form.sku.trim(),
        name: form.name.trim(),
        imageUrl: form.imageUrl.trim(),
        ip: form.ip.trim(),
        role: form.role.trim(),
        category: form.category,
        price: Number(form.price),
        stock: Number(form.stock),
        location: form.location,
        status: form.status,
        note: form.note.trim()
      }

      const saved = await (props.mode === 'edit' && props.item
        ? store.updateItem(props.item.id, payload)
        : store.addItem(payload))

      ElMessage.success(props.mode === 'edit' ? '库存信息已保存' : '商品已新增到库存台账')
      emit('saved', saved)
      visible.value = false
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '保存失败，请稍后重试')
    } finally {
      submitting.value = false
    }
  }
</script>

<style scoped>
  .inventory-form {
    max-height: 68vh;
    padding-right: 4px;
    overflow-y: auto;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2px 18px;
  }

  .span-2 {
    grid-column: span 2 / span 2;
  }

  .field-hint {
    width: 100%;
    margin-top: 4px;
    font-size: 12px;
    line-height: 1.4;
    color: var(--art-gray-500);
  }

  .category-option {
    display: inline-flex;
    gap: 8px;
    align-items: center;
  }

  .category-emoji {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    font-size: 13px;
    border-radius: 7px;
  }

  .dialog-footer {
    display: flex;
    gap: 10px;
    justify-content: flex-end;
  }

  @media (width <= 640px) {
    .form-grid {
      grid-template-columns: 1fr;
    }

    .span-2 {
      grid-column: span 1 / span 1;
    }
  }
</style>
