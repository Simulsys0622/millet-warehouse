<!-- 角色管理：角色列表与权限配置 -->
<template>
  <div class="roles-page">
    <header class="page-heading">
      <div>
        <h2 class="page-title">角色管理</h2>
        <p class="page-subtitle">
          配置每个角色拥有的操作权限；账号在「用户管理」中分配角色后即获得对应权限
        </p>
      </div>
      <div class="heading-actions">
        <ElButton :icon="Refresh" :loading="loading" @click="loadRoles">刷新</ElButton>
        <ElButton type="primary" :icon="Plus" @click="openCreate">新增角色</ElButton>
      </div>
    </header>

    <div class="role-summary">
      <span class="summary-text">共 {{ roles.length }} 个角色</span>
      <span class="summary-dot">·</span>
      <span>内置 {{ builtinCount }} 个</span>
      <span class="summary-dot">·</span>
      <span>自定义 {{ customCount }} 个</span>
    </div>

    <div v-loading="loading" class="role-grid">
      <ElEmpty
        v-if="!loading && roles.length === 0"
        class="role-empty"
        description="暂无角色"
        :image-size="88"
      />

      <article v-for="role in roles" :key="role.id" class="art-card role-card">
        <div class="role-head">
          <div class="role-main">
            <div class="role-icon" :class="roleIconClass(role)">
              <ElIcon><Lock /></ElIcon>
            </div>
            <div class="role-info">
              <div class="role-title">
                <span class="role-name">{{ role.name }}</span>
                <span v-if="role.builtin" class="builtin-tag">内置</span>
                <span v-if="role.isSuper" class="super-tag">固定全部权限</span>
              </div>
              <div class="role-code">{{ role.code }}</div>
            </div>
          </div>
          <span class="role-users">{{ role.userCount }} 个账号</span>
        </div>

        <p class="role-desc">{{ role.description || '暂无角色描述' }}</p>

        <div class="role-permissions">
          <template v-if="role.permissions.length">
            <span
              v-for="key in role.permissions"
              :key="key"
              class="permission-chip"
              :class="{ 'is-all': role.isSuper }"
            >
              {{ permissionLabelMap[key] || key }}
            </span>
          </template>
          <span v-else class="permission-chip is-readonly">只读访问（无操作权限）</span>
        </div>

        <div class="role-footer">
          <div class="role-actions">
            <ElButton link type="primary" size="small" @click="openEdit(role)">编辑</ElButton>
            <ElButton
              link
              type="danger"
              size="small"
              :disabled="role.builtin"
              @click="handleDelete(role)"
              >删除</ElButton
            >
          </div>
        </div>
      </article>
    </div>

    <ElDialog
      v-model="dialogVisible"
      :title="dialogMode === 'add' ? '新增角色' : '编辑角色'"
      width="min(680px, 94vw)"
      align-center
      destroy-on-close
      :close-on-click-modal="false"
    >
      <ElForm ref="formRef" :model="form" :rules="formRules" label-position="top" class="role-form">
        <div class="form-row">
          <ElFormItem label="角色名称" prop="name">
            <ElInput
              v-model="form.name"
              maxlength="20"
              show-word-limit
              placeholder="例如：运营专员"
            />
          </ElFormItem>

          <ElFormItem label="角色编码" prop="code">
            <ElInput
              v-model="form.code"
              :disabled="dialogMode === 'edit'"
              maxlength="30"
              placeholder="留空自动生成，例如 R_EDITOR"
            />
          </ElFormItem>
        </div>

        <ElFormItem label="角色描述" prop="description">
          <ElInput
            v-model="form.description"
            maxlength="100"
            show-word-limit
            placeholder="选填，说明这个角色的职责范围"
          />
        </ElFormItem>

        <ElFormItem label="操作权限">
          <div class="permission-dialog">
            <div v-if="editingSuper" class="super-hint">
              超级管理员固定拥有全部权限，不能取消。
            </div>
            <section v-for="group in permissionGroups" :key="group.key" class="permission-group">
              <div class="group-head">
                <span class="group-title">{{ group.title }}</span>
                <span class="group-hint">{{ group.hint }}</span>
              </div>
              <ElCheckboxGroup
                v-model="form.permissions"
                :disabled="editingSuper"
                class="permission-grid"
              >
                <ElCheckbox
                  v-for="item in group.items"
                  :key="item.key"
                  :value="item.key"
                  class="permission-item"
                >
                  <span class="perm-label">{{ item.label }}</span>
                  <span class="perm-desc">{{ item.desc }}</span>
                </ElCheckbox>
              </ElCheckboxGroup>
            </section>
          </div>
        </ElFormItem>
      </ElForm>

      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="handleSubmit">
          {{ dialogMode === 'add' ? '确认新增' : '保存修改' }}
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { Lock, Plus, Refresh } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import {
    createManagedRole,
    deleteManagedRole,
    fetchManagedRoles,
    updateManagedRole,
    type ManagedRole
  } from '@/api/roles'
  import { fetchGetUserInfo } from '@/api/auth'
  import {
    normalizePermissionKeys,
    permissionGroups,
    permissionLabelMap
  } from '@/config/permissions'
  import { useUserStore } from '@/store/modules/user'

  defineOptions({ name: 'Roles' })

  const userStore = useUserStore()
  const loading = ref(false)
  const saving = ref(false)
  const roles = ref<ManagedRole[]>([])

  const builtinCount = computed(() => roles.value.filter((role) => role.builtin).length)
  const customCount = computed(() => roles.value.filter((role) => !role.builtin).length)

  const roleIconClass = (role: ManagedRole) => {
    if (role.isSuper) return 'is-super'
    if (role.code === 'R_ADMIN') return 'is-admin'
    if (role.code === 'R_USER') return 'is-user'
    return 'is-custom'
  }

  const loadRoles = async () => {
    loading.value = true
    try {
      const result = await fetchManagedRoles()
      roles.value = result.roles
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      loading.value = false
    }
  }

  const refreshSelfInfo = async () => {
    try {
      const info = await fetchGetUserInfo()
      if (info) userStore.setUserInfo(info)
    } catch {
      // 刷新当前账号信息失败时忽略，下一次路由初始化会重新拉取
    }
  }

  /* --------------------------------- 新增 / 编辑 -------------------------------- */

  const dialogVisible = ref(false)
  const dialogMode = ref<'add' | 'edit'>('add')
  const editingRole = ref<ManagedRole | null>(null)
  const formRef = ref<FormInstance>()

  const form = reactive({
    name: '',
    code: '',
    description: '',
    permissions: [] as string[]
  })

  const editingSuper = computed(
    () => dialogMode.value === 'edit' && editingRole.value?.isSuper === true
  )

  const formRules = computed<FormRules>(() => ({
    name: [
      { required: true, message: '请输入角色名称', trigger: 'blur' },
      { min: 2, max: 20, message: '角色名称需要 2-20 个字符', trigger: 'blur' }
    ],
    code: [
      {
        validator: (_rule, value: string, callback) => {
          if (dialogMode.value === 'edit' || !value) {
            callback()
            return
          }
          if (!/^[A-Za-z][A-Za-z0-9_]{1,29}$/.test(value.trim())) {
            callback(new Error('角色编码需以字母开头，只含字母、数字和下划线，长度 2-30'))
            return
          }
          callback()
        },
        trigger: 'blur'
      }
    ]
  }))

  const openCreate = () => {
    editingRole.value = null
    dialogMode.value = 'add'
    form.name = ''
    form.code = ''
    form.description = ''
    form.permissions = []
    dialogVisible.value = true
  }

  const openEdit = (role: ManagedRole) => {
    editingRole.value = role
    dialogMode.value = 'edit'
    form.name = role.name
    form.code = role.code
    form.description = role.description
    form.permissions = [...role.permissions]
    dialogVisible.value = true
  }

  const handleSubmit = async () => {
    const valid = await formRef.value?.validate().catch(() => false)
    if (!valid) return
    saving.value = true
    try {
      if (dialogMode.value === 'add') {
        await createManagedRole({
          name: form.name.trim(),
          code: form.code.trim() || undefined,
          description: form.description.trim(),
          permissions: normalizePermissionKeys(form.permissions)
        })
        ElMessage.success('角色已新增')
      } else if (editingRole.value) {
        await updateManagedRole(editingRole.value.id, {
          name: form.name.trim(),
          description: form.description.trim(),
          permissions: editingRole.value.isSuper
            ? undefined
            : normalizePermissionKeys(form.permissions)
        })
        ElMessage.success('角色已更新')
      }
      dialogVisible.value = false
      await Promise.all([loadRoles(), refreshSelfInfo()])
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      saving.value = false
    }
  }

  const handleDelete = (role: ManagedRole) => {
    if (role.builtin) return
    ElMessageBox.confirm(
      `确定删除角色「${role.name}」（${role.code}）？此操作不可恢复。`,
      '删除角色',
      {
        confirmButtonText: '确认删除',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
      .then(async () => {
        try {
          await deleteManagedRole(role.id)
          ElMessage.success('角色已删除')
          await loadRoles()
        } catch {
          // 错误提示由请求拦截器统一处理
        }
      })
      .catch(() => {})
  }

  onMounted(loadRoles)
</script>

<style scoped>
  .roles-page {
    display: flex;
    flex-direction: column;
    gap: 14px;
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
  }

  .role-summary {
    display: flex;
    gap: 8px;
    align-items: center;
    padding: 0 2px;
    font-size: 13px;
    color: var(--art-gray-500);
  }

  .summary-text {
    font-weight: 600;
    color: var(--art-gray-700);
  }

  .summary-dot {
    color: var(--art-gray-300);
  }

  .role-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    min-height: 180px;
  }

  .role-empty {
    grid-column: 1 / -1;
  }

  .role-card {
    display: flex;
    flex-direction: column;
    padding: 18px 20px 14px;
  }

  .role-head {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 16px;
    align-items: center;
    justify-content: space-between;
  }

  .role-main {
    display: flex;
    gap: 12px;
    align-items: center;
    min-width: 0;
  }

  .role-icon {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 42px;
    font-size: 20px;
    border-radius: 13px;
  }

  .role-icon.is-super {
    color: #6549d8;
    background: rgb(116 88 232 / 13%);
  }

  .role-icon.is-admin {
    color: #1d74c9;
    background: rgb(60 154 232 / 14%);
  }

  .role-icon.is-user {
    color: #168a67;
    background: rgb(24 163 120 / 13%);
  }

  .role-icon.is-custom {
    color: #b26a00;
    background: rgb(232 134 26 / 15%);
  }

  .role-info {
    min-width: 0;
  }

  .role-title {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .role-name {
    font-size: 16px;
    font-weight: 600;
    color: var(--art-gray-900);
  }

  .builtin-tag,
  .super-tag {
    display: inline-flex;
    align-items: center;
    height: 20px;
    padding: 0 7px;
    font-size: 11px;
    border-radius: 999px;
  }

  .builtin-tag {
    color: var(--art-gray-500);
    background: var(--art-gray-100);
  }

  .super-tag {
    color: #6549d8;
    background: rgb(116 88 232 / 12%);
  }

  .role-code {
    margin-top: 4px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .role-users {
    flex: none;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .role-desc {
    min-height: 20px;
    margin: 12px 0 10px;
    font-size: 13px;
    line-height: 1.6;
    color: var(--art-gray-500);
  }

  .role-permissions {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    gap: 6px;
    align-content: flex-start;
  }

  .permission-chip {
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    padding: 2px 9px;
    font-size: 12px;
    color: #1d74c9;
    background: rgb(60 154 232 / 11%);
    border-radius: 999px;
  }

  .permission-chip.is-all {
    color: #6549d8;
    background: rgb(116 88 232 / 11%);
  }

  .permission-chip.is-readonly {
    color: var(--art-gray-500);
    background: var(--art-gray-100);
  }

  .role-footer {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: flex-end;
    padding-top: 10px;
    margin-top: 12px;
    border-top: 1px solid var(--art-gray-200);
  }

  .role-actions {
    display: flex;
    gap: 4px;
  }

  .form-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  .permission-dialog {
    width: 100%;
    padding: 12px;
    background: var(--art-gray-50);
    border: 1px solid var(--art-gray-200);
    border-radius: 12px;
  }

  .super-hint {
    margin-bottom: 10px;
    font-size: 12px;
    color: #6549d8;
  }

  .permission-group + .permission-group {
    margin-top: 12px;
  }

  .group-head {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 10px;
    align-items: baseline;
    margin-bottom: 8px;
  }

  .group-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .group-hint {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .permission-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 8px;
    width: 100%;
  }

  .permission-grid :deep(.el-checkbox) {
    display: flex;
    align-items: flex-start;
    width: 100%;
    height: auto;
    padding: 9px 11px;
    margin-right: 0;
    white-space: normal;
    background: var(--default-box-color);
    border: 1px solid var(--art-gray-200);
    border-radius: 10px;
  }

  .permission-grid :deep(.el-checkbox.is-checked) {
    background: color-mix(in srgb, var(--el-color-primary) 6%, var(--default-box-color));
    border-color: color-mix(in srgb, var(--el-color-primary) 45%, var(--art-gray-200));
  }

  .permission-grid :deep(.el-checkbox__input) {
    margin-top: 1px;
  }

  .permission-grid :deep(.el-checkbox__label) {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-left: 10px;
    line-height: 1.3;
    white-space: normal;
  }

  .perm-label {
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .perm-desc {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  @media (width <= 900px) {
    .role-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (width <= 640px) {
    .role-card {
      padding: 14px 12px 12px;
    }

    .form-row {
      grid-template-columns: 1fr;
      gap: 0;
    }
  }
</style>
