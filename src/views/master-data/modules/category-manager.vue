<!-- 资料管理：品类字典 -->
<template>
  <div class="flex flex-col">
    <div class="flex shrink-0 flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-base font-semibold text-g-800">品类字典</h3>
        <p class="mt-1 text-xs leading-5 text-g-500">
          新增品类后会立即出现在库存筛选和新增 / 编辑弹窗中；正在被商品使用的品类不能删除。
        </p>
      </div>
      <ElButton v-if="hasAuth('master-data:add')" type="primary" :icon="Plus" @click="openCreate"
        >新增品类</ElButton
      >
    </div>

    <div class="mt-3">
      <ArtTable
        :data="pagedCategories"
        row-key="id"
        class="w-full"
        :loading="store.loading"
        :show-table-header="false"
        scrollbar-always-on
        :pagination-options="{ align: 'right' }"
        :border="false"
        :stripe="false"
        :pagination="{ current: currentPage, size: pageSize, total: store.categories.length }"
        empty-text="暂无品类"
        @pagination:current-change="currentPage = $event"
        @pagination:size-change="pageSize = $event"
      >
        <ElTableColumn prop="name" label="品类名称" min-width="200" />
        <ElTableColumn label="商品数">
          <template #default="{ row }">
            {{ itemCount(row.name) }}
          </template>
        </ElTableColumn>
        <ElTableColumn
          v-if="hasAuth('master-data:edit') || hasAuth('master-data:delete')"
          label="操作"
          width="140"
        >
          <template #default="{ row }">
            <ElButton v-if="hasAuth('master-data:edit')" type="primary" link @click="openEdit(row)"
              >编辑</ElButton
            >
            <ElButton v-if="hasAuth('master-data:delete')" type="danger" link @click="remove(row)"
              >删除</ElButton
            >
          </template>
        </ElTableColumn>
      </ArtTable>
    </div>

    <ElDialog
      v-model="dialogVisible"
      :title="editingId == null ? '新增品类' : '编辑品类'"
      width="440px"
      destroy-on-close
    >
      <ElForm ref="formRef" :model="form" :rules="rules" label-position="top">
        <ElFormItem label="品类名称" prop="name">
          <ElInput
            v-model="form.name"
            maxlength="30"
            placeholder="请输入品类名称"
            @keyup.enter="save"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="save">保存</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { Plus } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import {
    createInventoryCategory,
    deleteInventoryCategory,
    updateInventoryCategory
  } from '@/api/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'
  import type { CategoryForm, InventoryCategory } from '@/types/inventory'

  defineOptions({ name: 'CategoryManager' })

  const store = useInventoryStore()
  const { hasAuth } = useAuth()
  const formRef = ref<FormInstance>()
  const dialogVisible = ref(false)
  const saving = ref(false)
  const editingId = ref<number | null>(null)
  const form = reactive<CategoryForm>({ name: '', sortOrder: 0 })
  const currentPage = ref(1)
  const pageSize = ref(10)
  const pagedCategories = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value
    return store.categories.slice(start, start + pageSize.value)
  })

  watch(pageSize, () => {
    currentPage.value = 1
  })

  watch(
    () => store.categories.length,
    () => {
      const maxPage = Math.max(1, Math.ceil(store.categories.length / pageSize.value))
      if (currentPage.value > maxPage) currentPage.value = maxPage
    }
  )

  const rules: FormRules = {
    name: [{ required: true, message: '请输入品类名称', trigger: 'blur' }]
  }

  const itemCount = (name: string) => {
    return store.merchItems.filter((item) => item.category === name).length
  }

  const refreshData = async () => {
    await Promise.all([store.fetchDictionaries(), store.fetchItems(), store.fetchMerchItems()])
  }

  const openCreate = () => {
    editingId.value = null
    form.name = ''
    form.sortOrder = Math.max(0, ...store.categories.map((item) => item.sortOrder)) + 1
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
  }

  const openEdit = (row: InventoryCategory) => {
    editingId.value = row.id
    form.name = row.name
    form.sortOrder = row.sortOrder
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
  }

  const save = async () => {
    if (!formRef.value || saving.value) return
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return

    saving.value = true
    try {
      const payload: CategoryForm = { name: form.name.trim(), sortOrder: form.sortOrder }
      if (editingId.value == null) {
        await createInventoryCategory(payload)
        ElMessage.success('品类已新增')
      } else {
        await updateInventoryCategory(editingId.value, payload)
        ElMessage.success('品类已保存')
      }
      await refreshData()
      dialogVisible.value = false
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '保存失败，请稍后重试')
    } finally {
      saving.value = false
    }
  }

  const remove = (row: InventoryCategory) => {
    ElMessageBox.confirm(`确定删除品类「${row.name}」吗？`, '删除品类', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
      .then(async () => {
        try {
          await deleteInventoryCategory(row.id)
          await refreshData()
          ElMessage.success(`品类「${row.name}」已删除`)
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '删除失败，请稍后重试')
        }
      })
      .catch(() => {})
  }
</script>
