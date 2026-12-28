<!-- 资料管理：系列字典 -->
<template>
  <div class="flex flex-col">
    <div class="flex shrink-0 flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-base font-semibold text-g-800">系列字典</h3>
        <p class="mt-1 text-xs leading-5 text-g-500">
          系列挂在所属 IP 下；新增或改名后，关联商品的名称会按「系列 · 品类 ·
          角色」自动更新。排序数字越小越靠前，可在新增 / 编辑弹窗中修改。
        </p>
      </div>
      <ElButton v-if="hasAuth('master-data:add')" type="primary" :icon="Plus" @click="openCreate"
        >新增系列</ElButton
      >
    </div>

    <div class="mt-3">
      <ArtTable
        :data="pagedSeries"
        row-key="id"
        class="w-full"
        :show-table-header="false"
        scrollbar-always-on
        :pagination-options="{ align: 'right' }"
        :border="false"
        :stripe="false"
        :pagination="{ current: currentPage, size: pageSize, total: store.series.length }"
        empty-text="暂无系列"
        @pagination:current-change="currentPage = $event"
        @pagination:size-change="pageSize = $event"
      >
        <ElTableColumn prop="name" label="系列名称" min-width="180" />
        <ElTableColumn prop="sortOrder" label="排序" />
        <ElTableColumn label="所属 IP">
          <template #default="{ row }">
            {{ ipName(row.ipId) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="类型">
          <template #default="{ row }">
            {{ kindLabel(row.kind) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="合作方">
          <template #default="{ row }">
            {{ row.partnerName || '-' }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="商品数">
          <template #default="{ row }">
            {{ row.itemCount ?? 0 }}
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
      :title="editingId == null ? '新增系列' : '编辑系列'"
      width="560px"
      destroy-on-close
    >
      <ElForm ref="formRef" :model="form" :rules="rules" label-position="top">
        <div class="grid grid-cols-2 gap-x-4 max-sm:grid-cols-1">
          <ElFormItem label="系列名称" prop="name">
            <ElInput v-model="form.name" maxlength="60" placeholder="例如：深空映像" />
          </ElFormItem>
          <ElFormItem label="所属 IP" prop="ipId">
            <ElSelect v-model="form.ipId" placeholder="选择所属 IP" style="width: 100%">
              <ElOption v-for="ip in store.ips" :key="ip.id" :label="ip.name" :value="ip.id" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="系列类型" prop="kind">
            <ElSelect v-model="form.kind" style="width: 100%">
              <ElOption
                v-for="item in kindOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="合作方" prop="partnerName">
            <ElInput v-model="form.partnerName" maxlength="60" placeholder="联动合作方（选填）" />
          </ElFormItem>
          <ElFormItem label="排序" prop="sortOrder">
            <ElInputNumber
              v-model="form.sortOrder"
              :min="0"
              :max="9999"
              :step="1"
              :precision="0"
              controls-position="right"
              placeholder="数字越小越靠前"
              style="width: 100%"
            />
          </ElFormItem>
        </div>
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
    createInventorySeries,
    deleteInventorySeries,
    updateInventorySeries
  } from '@/api/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'
  import type { InventorySeries, SeriesForm } from '@/types/inventory'

  defineOptions({ name: 'SeriesManager' })

  const store = useInventoryStore()
  const { hasAuth } = useAuth()
  const formRef = ref<FormInstance>()
  const dialogVisible = ref(false)
  const saving = ref(false)
  const editingId = ref<number | null>(null)

  const kindOptions = [
    { value: 'normal', label: '普通' },
    { value: 'collab', label: '联动' },
    { value: 'limited', label: '限定' },
    { value: 'event', label: '活动快闪' }
  ] as const

  const form = reactive<SeriesForm>({
    ipId: null,
    name: '',
    kind: 'normal',
    partnerName: '',
    releaseDate: '',
    sortOrder: 0
  })
  const currentPage = ref(1)
  const pageSize = ref(10)
  const pagedSeries = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value
    return store.series.slice(start, start + pageSize.value)
  })

  watch(pageSize, () => {
    currentPage.value = 1
  })

  watch(
    () => store.series.length,
    () => {
      const maxPage = Math.max(1, Math.ceil(store.series.length / pageSize.value))
      if (currentPage.value > maxPage) currentPage.value = maxPage
    }
  )

  const rules: FormRules = {
    name: [{ required: true, message: '请输入系列名称', trigger: 'blur' }],
    ipId: [{ required: true, message: '请选择所属 IP', trigger: 'change' }]
  }

  const ipName = (ipId: number) => store.ips.find((ip) => ip.id === ipId)?.name ?? '-'
  const kindLabel = (kind: string) => {
    return kindOptions.find((item) => item.value === kind)?.label ?? kind
  }
  const refreshData = async () => {
    await store.fetchDictionaries()
  }

  const openCreate = () => {
    editingId.value = null
    form.name = ''
    form.ipId = store.ips.find((ip) => ip.name === '鸣潮')?.id ?? store.ips[0]?.id ?? null
    form.kind = 'normal'
    form.partnerName = ''
    form.releaseDate = ''
    form.sortOrder = Math.max(0, ...store.series.map((item) => item.sortOrder)) + 1
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
  }

  const openEdit = (row: InventorySeries) => {
    editingId.value = row.id
    form.name = row.name
    form.ipId = row.ipId
    form.kind = row.kind
    form.partnerName = row.partnerName ?? ''
    form.releaseDate = row.releaseDate ?? ''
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
      const payload: SeriesForm = {
        ...form,
        name: form.name.trim(),
        partnerName: form.partnerName?.trim() || null,
        releaseDate: form.releaseDate || null
      }
      if (editingId.value == null) {
        await createInventorySeries(payload)
        ElMessage.success('系列已新增')
      } else {
        await updateInventorySeries(editingId.value, payload)
        ElMessage.success('系列已保存')
      }
      await refreshData()
      dialogVisible.value = false
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '保存失败，请稍后重试')
    } finally {
      saving.value = false
    }
  }

  const remove = (row: InventorySeries) => {
    ElMessageBox.confirm(`确定删除系列「${row.name}」吗？`, '删除系列', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
      .then(async () => {
        try {
          await deleteInventorySeries(row.id)
          await refreshData()
          ElMessage.success(`系列「${row.name}」已删除`)
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '删除失败，请稍后重试')
        }
      })
      .catch(() => {})
  }
</script>
