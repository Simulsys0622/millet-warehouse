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
        <ElFormItem label="商品图片" prop="imageUrl" class="span-2">
          <div class="image-uploader">
            <ElUpload
              :show-file-list="false"
              :disabled="uploadingImage"
              :before-upload="beforeImageUpload"
              :http-request="handleUploadRequest"
              :on-success="handleImageSuccess"
              :on-error="handleImageError"
              accept="image/jpeg,image/png,image/webp,image/gif"
            >
              <div v-if="form.imageUrl" class="image-preview-card">
                <div class="image-preview">
                  <img :src="form.imageUrl" alt="商品图片" data-preview-image />
                </div>
                <div class="image-preview-info">
                  <span class="image-uploaded">图片已上传</span>
                  <div class="image-preview-actions">
                    <ElButton type="primary" link :loading="uploadingImage"> 更换图片 </ElButton>
                    <ElButton
                      type="danger"
                      link
                      :disabled="uploadingImage"
                      @click.stop="removeImage"
                    >
                      移除
                    </ElButton>
                  </div>
                </div>
              </div>
              <button v-else type="button" class="image-upload-trigger" :disabled="uploadingImage">
                <span class="upload-copy">
                  <span class="upload-title">{{
                    uploadingImage ? '图片上传中…' : '选择本地图片'
                  }}</span>
                  <small>支持 JPG、PNG、WebP、GIF，最大 5MB</small>
                </span>
              </button>
            </ElUpload>
          </div>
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
          <ElSelect
            v-model="roleNames"
            multiple
            filterable
            collapse-tags
            collapse-tags-tooltip
            :disabled="currentIpId == null"
            :placeholder="currentIpId == null ? '请先选择所属 IP' : '选择角色（可搜索，可多选）'"
            style="width: 100%"
          >
            <ElOption
              v-for="item in availableCharacters"
              :key="item.id"
              :label="item.name"
              :value="item.name"
            />
          </ElSelect>
        </ElFormItem>

        <ElFormItem label="品类" prop="category">
          <ElCascader
            v-model="form.category"
            :options="categoryOptions"
            :props="{ emitPath: false, expandTrigger: 'hover' }"
            filterable
            placeholder="选择品类"
            style="width: 100%"
          />
        </ElFormItem>

        <ElFormItem label="款型">
          <ElSelect
            v-model="form.seriesId"
            clearable
            filterable
            :disabled="currentIpId == null"
            :placeholder="currentIpId == null ? '请先选择所属 IP' : '可选：选择所属款型'"
            style="width: 100%"
          >
            <ElOption
              v-for="item in availableSeries"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </ElSelect>
        </ElFormItem>

        <ElFormItem label="主题">
          <ElSelect
            v-model="form.themeId"
            clearable
            filterable
            :disabled="currentIpId == null"
            :placeholder="
              currentIpId == null ? '请先选择所属 IP' : '可选：选择官方主题（如 琉光彩影）'
            "
            style="width: 100%"
          >
            <ElOption
              v-for="item in availableThemes"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </ElSelect>
        </ElFormItem>

        <ElFormItem label="款式">
          <ElInput
            v-model="form.style"
            maxlength="40"
            clearable
            placeholder="选填，例如：原版 / 第一弹"
          />
        </ElFormItem>

        <ElFormItem label="商品名称（选填）" class="span-2">
          <ElInput
            v-model="form.customName"
            maxlength="80"
            clearable
            :placeholder="`留空自动生成：${autoNamePreview}`"
          />
          <div class="name-preview">
            当前展示名称：<strong>{{ displayNamePreview }}</strong>
          </div>
        </ElFormItem>

        <ElFormItem label="成本价（元）" prop="price">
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
        <ElButton
          type="primary"
          :loading="submitting"
          :disabled="uploadingImage"
          @click="handleSubmit"
        >
          {{ mode === 'edit' ? '保存修改' : '确认新增' }}
        </ElButton>
      </div>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElMessage, type FormInstance, type FormRules, type UploadProps } from 'element-plus'
  import { uploadInventoryImage } from '@/api/inventory'
  import {
    buildCategoryCascaderOptions,
    getLeafCategories,
    sortCharactersByVersionDesc
  } from '@/config/inventory'
  import type { InventoryForm, InventoryItem } from '@/types/inventory'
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
  const uploadingImage = ref(false)

  const createDefaultForm = (): InventoryForm => {
    const leafCategories = getLeafCategories(store.categories)
    return {
      imageUrl: '',
      ip: '',
      role: '',
      category:
        leafCategories.find((item) => item.name === '徽章')?.name ??
        leafCategories[0]?.name ??
        '徽章',
      seriesId: null,
      themeId: null,
      style: '',
      customName: '',
      price: 0,
      stock: 0,
      status: 'on_sale',
      note: ''
    }
  }

  const form = reactive<InventoryForm>(createDefaultForm())
  const categoryOptions = computed(() => buildCategoryCascaderOptions(store.categories))

  const autoNamePreview = computed(() => {
    const seriesName = store.series.find((item) => item.id === form.seriesId)?.name ?? ''
    const themeName = store.themes.find((item) => item.id === form.themeId)?.name ?? ''
    const lead = themeName || seriesName
    const parts = [lead, form.category, form.role.trim()].filter(Boolean)
    const style = form.style.trim()
    const name = `${parts.join(' · ')}${style ? `（${style}）` : ''}`
    return name || '主题/款型 · 品类 · 角色（款式）'
  })
  const displayNamePreview = computed(() => form.customName.trim() || autoNamePreview.value)

  const currentIpId = computed(() => store.ips.find((ip) => ip.name === form.ip)?.id ?? null)
  const availableSeries = computed(() =>
    currentIpId.value == null ? [] : store.series.filter((item) => item.ipId === currentIpId.value)
  )
  const availableThemes = computed(() =>
    currentIpId.value == null ? [] : store.themes.filter((item) => item.ipId === currentIpId.value)
  )
  const availableCharacters = computed(() =>
    currentIpId.value == null
      ? []
      : sortCharactersByVersionDesc(
          store.characters.filter((item) => item.ipId === currentIpId.value)
        )
  )
  const roleNames = computed<string[]>({
    get: () =>
      form.role
        .split(/[/、,，]/)
        .map((name) => name.trim())
        .filter(Boolean),
    set: (names) => {
      form.role = names.join(' / ')
    }
  })

  watch(
    () => form.ip,
    () => {
      if (form.seriesId != null) {
        const selected = store.series.find((item) => item.id === form.seriesId)
        if (!selected || selected.ipId !== currentIpId.value) form.seriesId = null
      }
      if (form.themeId != null) {
        const selected = store.themes.find((item) => item.id === form.themeId)
        if (!selected || selected.ipId !== currentIpId.value) form.themeId = null
      }
    }
  )

  const rules: FormRules = {
    ip: [{ required: true, message: '请选择或输入所属 IP', trigger: 'change' }],
    category: [{ required: true, message: '请选择品类', trigger: 'change' }],
    status: [{ required: true, message: '请选择销售状态', trigger: 'change' }]
  }

  const initForm = () => {
    if (props.mode === 'edit' && props.item) {
      Object.assign(form, {
        imageUrl: props.item.imageUrl || '',
        ip: props.item.ip,
        role: props.item.role,
        category: props.item.category,
        seriesId: props.item.seriesId ?? null,
        themeId: props.item.themeId ?? null,
        style: props.item.style ?? '',
        customName: props.item.customName ?? '',
        price: props.item.price,
        stock: props.item.stock,
        status: props.item.status,
        note: props.item.note
      })
    } else {
      Object.assign(form, createDefaultForm())
    }
    uploadingImage.value = false
    nextTick(() => formRef.value?.clearValidate())
  }

  watch(
    () => props.modelValue,
    (open) => {
      if (open) initForm()
    }
  )

  const removeImage = () => {
    if (uploadingImage.value) return
    form.imageUrl = ''
  }

  const beforeImageUpload: UploadProps['beforeUpload'] = (rawFile) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(rawFile.type)) {
      ElMessage.warning('只支持 JPG、PNG、WebP、GIF 图片')
      return false
    }
    if (rawFile.size > 5 * 1024 * 1024) {
      ElMessage.warning('图片不能超过 5MB')
      return false
    }
    return true
  }

  const handleUploadRequest: UploadProps['httpRequest'] = (options) => {
    uploadingImage.value = true
    return uploadInventoryImage(options.file).finally(() => {
      uploadingImage.value = false
    })
  }

  const handleImageSuccess: UploadProps['onSuccess'] = (response) => {
    const result = response as { url?: string }
    if (!result?.url) {
      ElMessage.error('图片上传失败，请稍后重试')
      return
    }
    form.imageUrl = result.url
    ElMessage.success('图片已上传')
  }

  const handleImageError: UploadProps['onError'] = (error) => {
    ElMessage.error(error instanceof Error ? error.message : '图片上传失败，请稍后重试')
  }

  const handleSubmit = async () => {
    if (!formRef.value || submitting.value || uploadingImage.value) return
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return

    submitting.value = true
    try {
      const payload: InventoryForm = {
        imageUrl: form.imageUrl.trim(),
        ip: form.ip.trim(),
        role: form.role.trim(),
        category: form.category,
        seriesId: form.seriesId ?? null,
        themeId: form.themeId ?? null,
        style: form.style.trim(),
        customName: form.customName.trim(),
        price: Number(form.price),
        stock: Number(form.stock),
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

  .name-preview {
    width: 100%;
    margin-top: 4px;
    font-size: 12px;
    line-height: 18px;
    color: var(--art-gray-400);
  }

  .name-preview strong {
    font-weight: 500;
    color: var(--art-gray-600);
  }

  .image-uploader {
    display: block;
    width: 100%;
  }

  .image-uploader :deep(.el-upload) {
    display: block;
    width: 100%;
  }

  .image-upload-trigger {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 96px;
    padding: 0 24px;
    font: inherit;
    color: var(--art-gray-500);
    text-align: left;
    cursor: pointer;
    background: var(--art-gray-100);
    border: 1px dashed var(--art-gray-200);
    border-radius: 12px;
    transition:
      border-color 0.18s ease,
      background-color 0.18s ease;
  }

  .image-upload-trigger:hover:not(:disabled) {
    background: color-mix(in srgb, var(--el-color-primary) 4%, var(--art-gray-100));
    border-color: var(--el-color-primary);
  }

  .image-upload-trigger:disabled {
    cursor: wait;
    opacity: 0.7;
  }

  .upload-copy {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: center;
  }

  .upload-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .image-upload-trigger:hover .upload-title {
    color: var(--el-color-primary);
  }

  .image-upload-trigger small {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .image-preview-card {
    display: flex;
    gap: 14px;
    align-items: center;
    width: 100%;
    padding: 10px;
    border: 1px solid var(--art-gray-200);
    border-radius: 10px;
  }

  .image-preview {
    flex: none;
    width: 84px;
    height: 84px;
    overflow: hidden;
    background: var(--art-gray-100);
    border-radius: 8px;
  }

  .image-preview img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .image-preview-info {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: flex-start;
  }

  .image-uploaded {
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .image-preview-actions {
    display: flex;
    gap: 10px;
    align-items: center;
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
