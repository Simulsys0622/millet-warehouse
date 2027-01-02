<!-- 用户管理：账号列表、角色分配、密码重置 -->
<template>
  <div class="users-page">
    <header class="page-heading">
      <div>
        <h2 class="page-title">用户管理</h2>
        <p class="page-subtitle">
          管理后台登录账号，给账号分配角色；每个角色拥有哪些权限在「角色管理」中统一配置
        </p>
      </div>
      <ElButton type="primary" :icon="Plus" @click="openCreate">新增账号</ElButton>
    </header>

    <div class="art-card sticky-panel">
      <div class="filter-card">
        <div class="filter-main">
          <ElInput
            v-model="filters.keyword"
            class="keyword-input"
            clearable
            placeholder="搜索账号或显示名称"
            :prefix-icon="Search"
          />
          <ElSelect v-model="filters.role" class="filter-select" clearable placeholder="全部角色">
            <ElOption
              v-for="role in roles"
              :key="role.code"
              :label="role.name"
              :value="role.code"
            />
          </ElSelect>
          <ElButton @click="resetFilters">重置筛选</ElButton>
        </div>
        <span class="filter-tip">当前账号不能修改自己的角色或删除自己</span>
      </div>
    </div>

    <div class="art-card table-card">
      <div class="table-toolbar">
        <div class="table-caption">
          <span>账号列表</span>
          <span class="count-badge">{{ filteredUsers.length }}</span>
        </div>
        <ElButton :icon="Refresh" :loading="loading" @click="loadUsers">刷新</ElButton>
      </div>

      <div v-if="loading && !users.length" class="loading-placeholder">账号加载中…</div>

      <template v-else-if="filteredUsers.length">
        <div class="table-scroll">
          <table class="user-table">
            <thead>
              <tr>
                <th>账号</th>
                <th>角色</th>
                <th>权限</th>
                <th>注册时间</th>
                <th class="col-actions">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in filteredUsers" :key="user.id">
                <td>
                  <div class="account-cell">
                    <div class="account-avatar" :class="roleClass(user.role)">
                      <img
                        v-if="user.avatar"
                        :src="user.avatar"
                        :alt="user.displayName"
                        @error="user.avatar = ''"
                      />
                      <span v-else>{{ initial(user) }}</span>
                    </div>
                    <div class="account-info">
                      <div class="account-name-line">
                        <span class="account-name">{{ user.displayName }}</span>
                        <span v-if="user.isSelf" class="self-tag">当前账号</span>
                      </div>
                      <div class="account-username">@{{ user.username }}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <div class="role-cell">
                    <span class="role-tag" :class="roleClass(user.role)">{{ user.roleName }}</span>
                    <span class="role-code">{{ user.role }}</span>
                  </div>
                </td>
                <td>
                  <span class="permission-summary" :class="permissionSummary(user).cls">
                    {{ permissionSummary(user).text }}
                  </span>
                </td>
                <td>
                  <span class="time-text">{{ formatDateTime(user.createdAt) }}</span>
                </td>
                <td>
                  <div class="row-actions">
                    <ElButton link type="primary" size="small" @click="openEdit(user)"
                      >编辑</ElButton
                    >
                    <ElButton
                      link
                      type="danger"
                      size="small"
                      :disabled="user.isSelf"
                      @click="handleDelete(user)"
                      >删除</ElButton
                    >
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="mobile-user-list">
          <article v-for="user in filteredUsers" :key="user.id" class="mobile-user-card">
            <div class="mobile-user-head">
              <div class="account-cell">
                <div class="account-avatar" :class="roleClass(user.role)">
                  <img
                    v-if="user.avatar"
                    :src="user.avatar"
                    :alt="user.displayName"
                    @error="user.avatar = ''"
                  />
                  <span v-else>{{ initial(user) }}</span>
                </div>
                <div class="account-info">
                  <div class="account-name-line">
                    <span class="account-name">{{ user.displayName }}</span>
                    <span v-if="user.isSelf" class="self-tag">当前账号</span>
                  </div>
                  <div class="account-username">@{{ user.username }}</div>
                </div>
              </div>
              <span class="role-tag" :class="roleClass(user.role)">{{ user.roleName }}</span>
            </div>
            <div class="mobile-user-meta">
              <span class="role-code">{{ user.role }}</span>
              <span class="permission-summary" :class="permissionSummary(user).cls">
                {{ permissionSummary(user).text }}
              </span>
              <span class="mobile-user-time">{{ formatDateTime(user.createdAt) }}</span>
            </div>
            <div class="mobile-user-actions">
              <ElButton link type="primary" size="small" @click="openEdit(user)">编辑</ElButton>
              <ElButton
                link
                type="danger"
                size="small"
                :disabled="user.isSelf"
                @click="handleDelete(user)"
                >删除</ElButton
              >
            </div>
          </article>
        </div>
      </template>

      <ElEmpty v-else description="没有找到匹配的账号" :image-size="88">
        <ElButton v-if="hasActiveFilters" @click="resetFilters">重置筛选</ElButton>
      </ElEmpty>
    </div>

    <ElDialog
      v-model="dialogVisible"
      :title="dialogMode === 'add' ? '新增账号' : '编辑账号'"
      width="min(520px, 94vw)"
      align-center
      destroy-on-close
      :close-on-click-modal="false"
    >
      <ElForm ref="formRef" :model="form" :rules="formRules" label-position="top" class="user-form">
        <ElFormItem label="显示名称" prop="displayName">
          <ElInput
            v-model="form.displayName"
            maxlength="20"
            show-word-limit
            placeholder="例如：仓库管理员"
          />
        </ElFormItem>

        <ElFormItem label="登录账号" prop="username">
          <ElInput
            v-model="form.username"
            :disabled="dialogMode === 'edit'"
            maxlength="20"
            placeholder="3-20 位字母、数字或下划线"
          />
        </ElFormItem>

        <ElFormItem :label="dialogMode === 'add' ? '登录密码' : '重置密码'" prop="password">
          <ElInput
            v-model="form.password"
            type="password"
            show-password
            maxlength="100"
            :placeholder="dialogMode === 'add' ? '至少 6 位密码' : '留空则不修改密码'"
          />
        </ElFormItem>

        <ElFormItem label="所属角色" prop="role">
          <ElSelect
            v-model="form.role"
            :disabled="roleSelectDisabled"
            placeholder="选择角色"
            style="width: 100%"
          >
            <ElOption
              v-for="role in roles"
              :key="role.code"
              :label="`${role.name}（${role.code}）`"
              :value="role.code"
            />
          </ElSelect>
          <div v-if="roleSelectDisabled" class="form-hint">不能修改当前登录账号的角色</div>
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
  import { Plus, Refresh, Search } from '@element-plus/icons-vue'
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import {
    createManagedUser,
    deleteManagedUser,
    fetchManagedUsers,
    updateManagedUser,
    type ManagedUser,
    type RoleOption
  } from '@/api/users'
  import { allPermissionKeys } from '@/config/permissions'
  import { useUserStore } from '@/store/modules/user'
  import { formatDateTime } from '@/utils/inventory'

  defineOptions({ name: 'Users' })

  const userStore = useUserStore()
  const loading = ref(false)
  const saving = ref(false)
  const users = ref<ManagedUser[]>([])
  const roles = ref<RoleOption[]>([])

  const filters = reactive({
    keyword: '',
    role: ''
  })

  const hasActiveFilters = computed(() => !!filters.keyword.trim() || !!filters.role)

  const filteredUsers = computed(() => {
    const keyword = filters.keyword.trim().toLowerCase()
    return users.value.filter((user) => {
      if (filters.role && user.role !== filters.role) return false
      if (!keyword) return true
      return (
        user.username.toLowerCase().includes(keyword) ||
        user.displayName.toLowerCase().includes(keyword)
      )
    })
  })

  const resetFilters = () => {
    filters.keyword = ''
    filters.role = ''
  }

  const roleClass = (role: string) => {
    if (role === 'R_SUPER') return 'is-super'
    if (role === 'R_ADMIN') return 'is-admin'
    if (role === 'R_USER') return 'is-user'
    return 'is-custom'
  }

  const initial = (user: ManagedUser) =>
    (user.displayName || user.username || '?').trim().slice(0, 1).toUpperCase()

  const permissionSummary = (user: ManagedUser) => {
    const count = user.permissions?.length ?? 0
    if (count === 0) return { text: '只读访问', cls: 'is-readonly' }
    if (count >= allPermissionKeys.length) return { text: '全部权限', cls: 'is-all' }
    return { text: `${count} 项权限`, cls: 'is-partial' }
  }

  const loadUsers = async () => {
    loading.value = true
    try {
      const result = await fetchManagedUsers()
      users.value = result.users
      roles.value = result.roles
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      loading.value = false
    }
  }

  /* --------------------------------- 新增 / 编辑 -------------------------------- */

  const dialogVisible = ref(false)
  const dialogMode = ref<'add' | 'edit'>('add')
  const editingUser = ref<ManagedUser | null>(null)
  const formRef = ref<FormInstance>()

  const form = reactive({
    displayName: '',
    username: '',
    password: '',
    role: 'R_USER'
  })

  const roleSelectDisabled = computed(
    () => dialogMode.value === 'edit' && !!editingUser.value?.isSelf
  )

  const formRules = computed<FormRules>(() => ({
    displayName: [
      { required: true, message: '请输入显示名称', trigger: 'blur' },
      { min: 2, max: 20, message: '显示名称需要 2-20 个字符', trigger: 'blur' }
    ],
    username: [
      { required: true, message: '请输入登录账号', trigger: 'blur' },
      { min: 3, max: 20, message: '账号需要 3-20 个字符', trigger: 'blur' }
    ],
    password: [
      {
        validator: (_rule, value: string, callback) => {
          if (dialogMode.value === 'add' && !value) {
            callback(new Error('请输入登录密码'))
            return
          }
          if (value && value.length < 6) {
            callback(new Error('密码长度不能少于 6 位'))
            return
          }
          callback()
        },
        trigger: 'blur'
      }
    ],
    role: [{ required: true, message: '请选择所属角色', trigger: 'change' }]
  }))

  const resetForm = () => {
    form.displayName = ''
    form.username = ''
    form.password = ''
    form.role = roles.value.some((role) => role.code === 'R_USER')
      ? 'R_USER'
      : (roles.value[roles.value.length - 1]?.code ?? '')
  }

  const openCreate = () => {
    editingUser.value = null
    dialogMode.value = 'add'
    resetForm()
    dialogVisible.value = true
  }

  const openEdit = (user: ManagedUser) => {
    editingUser.value = user
    dialogMode.value = 'edit'
    form.displayName = user.displayName
    form.username = user.username
    form.password = ''
    form.role = user.role
    dialogVisible.value = true
  }

  const handleSubmit = async () => {
    const valid = await formRef.value?.validate().catch(() => false)
    if (!valid) return
    saving.value = true
    try {
      if (dialogMode.value === 'add') {
        await createManagedUser({
          displayName: form.displayName.trim(),
          username: form.username.trim(),
          password: form.password,
          role: form.role
        })
        ElMessage.success('账号已创建')
      } else if (editingUser.value) {
        const payload: { displayName: string; role?: string; password?: string } = {
          displayName: form.displayName.trim()
        }
        const changedSelfPassword = editingUser.value.isSelf && Boolean(form.password)
        if (!editingUser.value.isSelf) payload.role = form.role
        if (form.password) payload.password = form.password
        await updateManagedUser(editingUser.value.id, payload)
        dialogVisible.value = false
        if (changedSelfPassword) {
          ElMessage.success('密码已修改，请重新登录')
          userStore.logOut()
          return
        }
        ElMessage.success('账号已更新')
      }
      dialogVisible.value = false
      await loadUsers()
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      saving.value = false
    }
  }

  const handleDelete = (user: ManagedUser) => {
    if (user.isSelf) return
    ElMessageBox.confirm(
      `确定删除账号「${user.displayName}」（@${user.username}）？删除后该账号的库存和售出记录也会一并移除，此操作不可恢复。`,
      '删除账号',
      {
        confirmButtonText: '确认删除',
        cancelButtonText: '取消',
        type: 'warning',
        confirmButtonClass: 'el-button--danger'
      }
    )
      .then(async () => {
        try {
          await deleteManagedUser(user.id)
          ElMessage.success('账号已删除')
          await loadUsers()
        } catch {
          // 错误提示由请求拦截器统一处理
        }
      })
      .catch(() => {})
  }

  onMounted(loadUsers)
</script>

<style scoped>
  .users-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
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

  .sticky-panel {
    position: sticky;
    top: 60px;
    z-index: 40;
    background: var(--default-box-color);
    border-radius: var(--custom-radius) !important;
    box-shadow: 0 6px 20px rgb(15 23 42 / 8%) !important;
  }

  .filter-card {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 16px;
    align-items: center;
    justify-content: space-between;
    padding: 14px 18px;
  }

  .filter-main {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
  }

  .keyword-input {
    width: 280px;
  }

  .filter-select {
    width: 160px;
  }

  .filter-tip {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .table-card {
    padding: 18px 20px 16px;
  }

  .table-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .table-caption {
    display: flex;
    gap: 8px;
    align-items: center;
    font-size: 16px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .count-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 24px;
    height: 22px;
    padding: 0 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--el-color-primary);
    background: color-mix(in srgb, var(--el-color-primary) 12%, transparent);
    border-radius: 999px;
  }

  .loading-placeholder {
    padding: 42px 0;
    font-size: 13px;
    color: var(--art-gray-400);
    text-align: center;
  }

  .table-scroll {
    overflow-x: auto;
  }

  @media (width >= 1000px) {
    .table-scroll {
      overflow: visible;
    }

    .user-table thead th {
      position: sticky;
      top: 126px;
      z-index: 20;
      box-shadow: 0 1px 0 var(--art-gray-200);
    }
  }

  .user-table {
    width: 100%;
    min-width: 720px;
    border-collapse: collapse;
  }

  .user-table th {
    padding: 10px 12px;
    font-size: 12px;
    font-weight: 600;
    color: var(--art-gray-500);
    text-align: left;
    white-space: nowrap;
    background: var(--art-gray-50);
  }

  .user-table th:first-child {
    border-radius: 8px 0 0 8px;
  }

  .user-table th:last-child {
    border-radius: 0 8px 8px 0;
  }

  .user-table td {
    padding: 12px;
    font-size: 13px;
    color: var(--art-gray-700);
    vertical-align: middle;
    border-bottom: 1px solid var(--art-gray-100);
  }

  .user-table tbody tr:last-child td {
    border-bottom: none;
  }

  .user-table tbody tr:hover td {
    background: color-mix(in srgb, var(--el-color-primary) 3%, transparent);
  }

  .user-table th.col-actions {
    width: 120px;
  }

  .account-cell {
    display: flex;
    gap: 10px;
    align-items: center;
    min-width: 190px;
  }

  .account-avatar {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    overflow: hidden;
    font-size: 15px;
    font-weight: 600;
    color: #fff;
    border-radius: 12px;
  }

  .account-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .account-avatar.is-super {
    background: linear-gradient(135deg, #7458e8, #4f46e5);
  }

  .account-avatar.is-admin {
    background: linear-gradient(135deg, #3c9ae8, #2563eb);
  }

  .account-avatar.is-user {
    background: linear-gradient(135deg, #53c7a8, #0f9b74);
  }

  .account-avatar.is-custom {
    background: linear-gradient(135deg, #e8a04f, #d97706);
  }

  .account-info {
    min-width: 0;
  }

  .account-name-line {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .account-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--art-gray-900);
  }

  .account-username {
    margin-top: 3px;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .self-tag {
    display: inline-flex;
    align-items: center;
    height: 20px;
    padding: 0 6px;
    font-size: 11px;
    color: #b26a00;
    background: rgb(232 134 26 / 14%);
    border-radius: 999px;
  }

  .role-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: flex-start;
  }

  .role-tag {
    display: inline-flex;
    align-items: center;
    height: 22px;
    padding: 0 8px;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
    border-radius: 999px;
  }

  .role-tag.is-super {
    color: #6549d8;
    background: rgb(116 88 232 / 12%);
  }

  .role-tag.is-admin {
    color: #1d74c9;
    background: rgb(60 154 232 / 13%);
  }

  .role-tag.is-user {
    color: #168a67;
    background: rgb(24 163 120 / 12%);
  }

  .role-tag.is-custom {
    color: #b26a00;
    background: rgb(232 134 26 / 14%);
  }

  .role-code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11px;
    color: var(--art-gray-400);
  }

  .permission-summary {
    display: inline-flex;
    align-items: center;
    height: 24px;
    padding: 0 8px;
    font-size: 12px;
    white-space: nowrap;
    border-radius: 999px;
  }

  .permission-summary.is-all {
    color: #168a67;
    background: rgb(24 163 120 / 12%);
  }

  .permission-summary.is-partial {
    color: #1d74c9;
    background: rgb(60 154 232 / 13%);
  }

  .permission-summary.is-readonly {
    color: var(--art-gray-500);
    background: var(--art-gray-100);
  }

  .time-text {
    font-size: 12px;
    color: var(--art-gray-500);
    white-space: nowrap;
  }

  .row-actions {
    display: flex;
    gap: 4px;
  }

  .row-actions .el-button {
    margin-left: 0;
  }

  .form-hint {
    margin-top: 4px;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .mobile-user-list {
    display: none;
  }

  @media (width <= 800px) {
    .users-page {
      gap: 12px;
    }

    .page-heading {
      align-items: flex-start;
    }

    .page-title {
      font-size: 22px;
    }

    .page-subtitle {
      font-size: 12px;
    }

    .page-heading > .el-button {
      width: 100%;
      height: 38px;
      margin-left: 0;
      border-radius: 10px;
    }

    .filter-card {
      gap: 8px;
      padding: 12px;
    }

    .filter-main {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      width: 100%;
    }

    .keyword-input,
    .filter-select {
      grid-column: 1 / -1;
      width: 100% !important;
      min-width: 0;
    }

    .filter-main :deep(.el-button) {
      grid-column: 1 / -1;
      width: 100%;
      margin-left: 0;
    }

    .table-card {
      padding: 14px 12px 12px;
    }

    .table-scroll {
      display: none;
    }

    .mobile-user-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mobile-user-card {
      padding: 12px;
      background: var(--default-box-color);
      border: 1px solid var(--art-gray-200);
      border-radius: 12px;
    }

    .mobile-user-head {
      display: flex;
      gap: 8px;
      align-items: flex-start;
      justify-content: space-between;
    }

    .mobile-user-head .account-cell {
      min-width: 0;
    }

    .mobile-user-head .role-tag {
      flex: none;
    }

    .mobile-user-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 8px;
      align-items: center;
      padding-top: 8px;
      margin-top: 10px;
      border-top: 1px solid var(--art-gray-100);
    }

    .mobile-user-time {
      margin-left: auto;
      font-size: 11px;
      color: var(--art-gray-400);
      white-space: nowrap;
    }

    .mobile-user-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
      padding-top: 4px;
    }

    .mobile-user-actions .el-button {
      margin-left: 0;
    }

    .filter-tip {
      display: none;
    }
  }
</style>
