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

    <div class="character-filters mt-3 flex shrink-0 flex-wrap items-center gap-2">
      <ElInput
        v-model="keyword"
        class="character-search"
        clearable
        :prefix-icon="Search"
        placeholder="搜索角色名"
      />
      <ElSelect v-model="ipFilter" class="character-ip" clearable placeholder="全部 IP">
        <ElOption v-for="ip in store.ips" :key="ip.id" :label="ip.name" :value="ip.id" />
      </ElSelect>
      <span class="character-count text-xs text-g-500"
        >共 {{ filteredCharacters.length }} 个角色</span
      >
    </div>

    <div class="mt-2">
      <div class="character-table-wrap">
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
              <ElButton
                v-if="hasAuth('master-data:edit')"
                type="primary"
                link
                @click="openEdit(row)"
                >编辑</ElButton
              >
              <ElButton v-if="hasAuth('master-data:delete')" type="danger" link @click="remove(row)"
                >删除</ElButton
              >
            </template>
          </ElTableColumn>
        </ArtTable>
      </div>

      <div class="mobile-character-list">
        <article v-for="character in pagedCharacters" :key="character.id" class="mobile-data-card">
          <div class="mobile-data-head">
            <span class="mobile-data-name">{{ character.name }}</span>
            <span class="mobile-data-version">v{{ character.version || '-' }}</span>
          </div>
          <div class="mobile-data-meta">
            <span>{{ ipName(character.ipId) }}</span>
          </div>
          <div class="mobile-data-actions">
            <ElButton
              v-if="hasAuth('master-data:edit')"
              type="primary"
              link
              size="small"
              @click="openEdit(character)"
              >编辑</ElButton
            >
            <ElButton
              v-if="hasAuth('master-data:delete')"
              type="danger"
              link
              size="small"
              @click="remove(character)"
              >删除</ElButton
            >
          </div>
        </article>
        <div v-if="filteredCharacters.length > pageSize" class="mobile-pagination">
          <ElPagination
            v-model:current-page="currentPage"
            :page-size="pageSize"
            :total="filteredCharacters.length"
            :pager-count="5"
            layout="prev, pager, next"
            small
            background
          />
        </div>
      </div>
    </div>

    <ElDialog
      v-model="dialogVisible"
      :title="editingId == null ? '新增角色' : '编辑角色'"
      width="min(480px, 94vw)"
      destroy-on-close
      :close-on-click-modal="false"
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
      await loadCharacters()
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
          await loadCharacters()
          ElMessage.success(`角色「${row.name}」已删除`)
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '删除失败，请稍后重试')
        }
      })
      .catch(() => {})
  }

  // 资料管理页初始化时会通过 fetchDictionaries 一并加载角色字典
</script>

<style scoped>
  .character-filters {
    position: sticky;
    top: var(--master-tools-sticky-top, 112px);
    z-index: 34;
    padding: 8px 0;
    margin-top: 0 !important;
    background: var(--default-box-color);
  }

  .character-search {
    width: 224px;
  }

  .character-ip {
    width: 160px;
  }

  .mobile-character-list {
    display: none;
  }

  @media (width <= 800px) {
    .character-filters {
      gap: 8px;
    }

    .character-search {
      flex: 1 1 100%;
      width: 100%;
    }

    .character-ip {
      flex: 1 1 0;
      width: auto;
      min-width: 0;
    }

    .character-count {
      flex: none;
      white-space: nowrap;
    }

    .character-table-wrap {
      display: none;
    }

    .mobile-character-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mobile-data-card {
      padding: 12px;
      background: var(--default-box-color);
      border: 1px solid var(--art-gray-200);
      border-radius: 12px;
    }

    .mobile-data-head {
      display: flex;
      gap: 8px;
      align-items: center;
      justify-content: space-between;
    }

    .mobile-data-name {
      min-width: 0;
      overflow: hidden;
      font-size: 14px;
      font-weight: 600;
      color: var(--art-gray-900);
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .mobile-data-version {
      flex: none;
      padding: 2px 7px;
      font-size: 11px;
      color: var(--art-gray-500);
      background: var(--art-gray-100);
      border-radius: 999px;
    }

    .mobile-data-meta {
      margin-top: 6px;
      font-size: 12px;
      color: var(--art-gray-500);
    }

    .mobile-data-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
      padding-top: 8px;
      margin-top: 8px;
      border-top: 1px solid var(--art-gray-100);
    }

    .mobile-data-actions .el-button {
      margin-left: 0;
    }

    .mobile-pagination {
      display: flex;
      justify-content: center;
      padding-top: 4px;
    }

    .mobile-pagination :deep(.el-pagination) {
      flex-wrap: wrap;
      row-gap: 6px;
      justify-content: center;
    }
  }
</style>
