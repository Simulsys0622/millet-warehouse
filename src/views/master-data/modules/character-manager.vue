<!-- 资料管理：角色字典 -->
<template>
  <div class="flex flex-col">
    <div class="flex shrink-0 flex-wrap items-start justify-between gap-3">
      <div>
        <h3 class="text-base font-semibold text-g-800">角色字典</h3>
        <p class="mt-1 text-xs leading-5 text-g-500">
          角色按所属 IP 维护；改名后关联商品的名称和角色列会自动更新，正在被商品使用的角色不能删除。
        </p>
      </div>
      <ElButton v-if="hasAuth('master-data:add')" type="primary" :icon="Plus" @click="openCreate"
        >新增角色</ElButton
      >
    </div>

    <div class="mt-3 flex shrink-0 flex-wrap items-center gap-2">
      <ElInput
        v-model="keyword"
        clearable
        :prefix-icon="Search"
        placeholder="搜索角色名"
        style="width: 224px"
      />
      <ElSelect v-model="ipFilter" clearable placeholder="全部 IP" style="width: 160px">
        <ElOption v-for="ip in store.ips" :key="ip.id" :label="ip.name" :value="ip.id" />
      </ElSelect>
      <span class="text-xs text-g-500">共 {{ filteredCharacters.length }} 个角色</span>
    </div>

    <div class="mt-2">
      <ArtTable
        :data="pagedCharacters"
        row-key="id"
        class="w-full"
        :loading="loading"
        :show-table-header="false"
        scrollbar-always-on
        :pagination-options="{ align: 'right' }"
        :border="false"
        :stripe="false"
        :pagination="{
          current: currentPage,
          size: pageSize,
          total: filteredCharacters.length
        }"
        empty-text="没有匹配的角色"
        @pagination:current-change="currentPage = $event"
        @pagination:size-change="pageSize = $event"
      >
        <ElTableColumn prop="name" label="角色名称" min-width="180" />
        <ElTableColumn label="所属 IP">
          <template #default="{ row }">
            {{ ipName(row.ipId) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="版本">
          <template #default="{ row }">
            {{ row.version || '-' }}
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
      :title="editingId == null ? '新增角色' : '编辑角色'"
      width="480px"
      destroy-on-close
    >
      <ElForm ref="formRef" :model="form" :rules="rules" label-position="top">
        <ElFormItem label="角色名称" prop="name">
          <ElInput
            v-model="form.name"
            maxlength="40"
            placeholder="例如：千咲"
            @keyup.enter="save"
          />
        </ElFormItem>
        <ElFormItem label="所属 IP" prop="ipId">
          <ElSelect v-model="form.ipId" placeholder="选择所属 IP" style="width: 100%">
            <ElOption v-for="ip in store.ips" :key="ip.id" :label="ip.name" :value="ip.id" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="版本（选填）" prop="version">
          <ElInput v-model="form.version" maxlength="20" placeholder="例如：2.0" />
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
  import { Plus, Search } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import {
    createInventoryCharacter,
    deleteInventoryCharacter,
    updateInventoryCharacter
  } from '@/api/inventory'
  import { useInventoryStore } from '@/store/modules/inventory'
  import { useAuth } from '@/hooks/core/useAuth'
  import type { CharacterForm, InventoryCharacter } from '@/types/inventory'

  defineOptions({ name: 'CharacterManager' })

  const store = useInventoryStore()
  const { hasAuth } = useAuth()
  const formRef = ref<FormInstance>()
  const loading = ref(false)
  const keyword = ref('')
  const ipFilter = ref<number | undefined>()
  const dialogVisible = ref(false)
  const saving = ref(false)
  const editingId = ref<number | null>(null)

  const form = reactive<CharacterForm>({
    ipId: null,
    name: '',
    version: '',
    sortOrder: 0
  })

  const rules: FormRules = {
    name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
    ipId: [{ required: true, message: '请选择所属 IP', trigger: 'change' }]
  }

  const ipName = (ipId: number) => store.ips.find((ip) => ip.id === ipId)?.name ?? '-'

  const filteredCharacters = computed(() => {
    const text = keyword.value.trim().toLowerCase()
    return store.characters.filter((item) => {
      if (ipFilter.value && item.ipId !== ipFilter.value) return false
      if (text && !item.name.toLowerCase().includes(text)) return false
      return true
    })
  })
  const currentPage = ref(1)
  const pageSize = ref(10)
  const pagedCharacters = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value
    return filteredCharacters.value.slice(start, start + pageSize.value)
  })

  watch([keyword, ipFilter], () => {
    currentPage.value = 1
  })

  watch(pageSize, () => {
    currentPage.value = 1
  })

  watch(
    () => filteredCharacters.value.length,
    () => {
      const maxPage = Math.max(1, Math.ceil(filteredCharacters.value.length / pageSize.value))
      if (currentPage.value > maxPage) currentPage.value = maxPage
    }
  )

  const loadCharacters = async () => {
    loading.value = true
    try {
      await store.fetchCharacters()
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '加载角色失败，请稍后重试')
    } finally {
      loading.value = false
    }
  }

  const openCreate = () => {
    editingId.value = null
    form.name = ''
    form.ipId = store.ips.find((ip) => ip.name === '鸣潮')?.id ?? store.ips[0]?.id ?? null
    form.version = ''
    form.sortOrder = Math.max(0, ...store.characters.map((item) => item.sortOrder)) + 1
    dialogVisible.value = true
    nextTick(() => formRef.value?.clearValidate())
  }

  const openEdit = (row: InventoryCharacter) => {
    editingId.value = row.id
    form.name = row.name
    form.ipId = row.ipId
    form.version = row.version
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
      const payload: CharacterForm = {
        ipId: form.ipId,
        name: form.name.trim(),
        version: form.version.trim(),
        sortOrder: form.sortOrder
      }
      if (editingId.value == null) {
        await createInventoryCharacter(payload)
        ElMessage.success('角色已新增')
      } else {
        await updateInventoryCharacter(editingId.value, payload)
        ElMessage.success('角色已保存')
      }
      await Promise.all([loadCharacters(), store.fetchItems(), store.fetchMerchItems()])
      dialogVisible.value = false
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '保存失败，请稍后重试')
    } finally {
      saving.value = false
    }
  }

  const remove = (row: InventoryCharacter) => {
    ElMessageBox.confirm(`确定删除角色「${row.name}」吗？`, '删除角色', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
      .then(async () => {
        try {
          await deleteInventoryCharacter(row.id)
          await Promise.all([loadCharacters(), store.fetchItems(), store.fetchMerchItems()])
          ElMessage.success(`角色「${row.name}」已删除`)
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '删除失败，请稍后重试')
        }
      })
      .catch(() => {})
  }

  onMounted(loadCharacters)
</script>
