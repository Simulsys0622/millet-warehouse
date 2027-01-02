<!-- 角色管理：角色列表与权限配置 -->
<template>
  <div class="roles-page">
    <header class="page-heading">
      <div>
        <h2 class="page-title">角色管理</h2>
        <p class="page-subtitle">
          配置每个角色拥有的菜单栏与操作权限；账号在「用户管理」中分配角色后即获得对应权限
        </p>
      </div>
      <ElButton type="primary" :icon="Plus" @click="openCreate">新建角色</ElButton>
    </header>

    <div class="art-card table-card">
      <div v-if="loading && !roles.length" class="loading-placeholder">角色加载中…</div>

      <template v-else-if="roles.length">
        <div class="table-scroll">
          <table class="role-table">
            <thead>
              <tr>
                <th class="col-name">角色名称</th>
                <th class="col-code">角色编码</th>
                <th>角色描述</th>
                <th class="col-actions">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="role in pagedRoles" :key="role.id">
                <td>
                  <div class="role-name-cell">
                    <span class="role-name">{{ role.name }}</span>
                    <ElIcon v-if="role.builtin" class="role-lock"><Lock /></ElIcon>
                  </div>
                </td>
                <td>
                  <span class="cell-text">{{ role.code }}</span>
                </td>
                <td>
                  <span class="desc-text" :title="role.description">{{
                    role.description || '—'
                  }}</span>
                </td>
                <td>
                  <div class="row-actions">
                    <ElButton link type="primary" size="small" @click="openEdit(role)"
                      >权限</ElButton
                    >
                    <ElButton
                      link
                      type="danger"
                      size="small"
                      :disabled="role.builtin"
                      @click="handleDelete(role)"
                      >删除</ElButton
                    >
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="mobile-role-list">
          <article v-for="role in pagedRoles" :key="role.id" class="mobile-role-card">
            <div class="mobile-role-head">
              <div class="role-name-cell">
                <span class="role-name">{{ role.name }}</span>
                <ElIcon v-if="role.builtin" class="role-lock"><Lock /></ElIcon>
              </div>
              <span class="role-code-pill">{{ role.code }}</span>
            </div>
            <p class="mobile-role-desc">{{ role.description || '—' }}</p>
            <div class="mobile-role-actions">
              <ElButton link type="primary" size="small" @click="openEdit(role)">权限</ElButton>
              <ElButton
                link
                type="danger"
                size="small"
                :disabled="role.builtin"
                @click="handleDelete(role)"
                >删除</ElButton
              >
            </div>
          </article>
        </div>

        <div class="pagination-row">
          <ElPagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :total="roles.length"
            :page-sizes="[10, 20, 50]"
            layout="prev, pager, next, sizes, jumper, total"
            background
          />
        </div>
      </template>

      <ElEmpty v-else description="暂无角色" :image-size="88" />
    </div>

    <ElDialog
      v-model="dialogVisible"
      :title="dialogMode === 'add' ? '新增角色' : '编辑角色'"
      width="min(740px, 94vw)"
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

        <ElFormItem label="功能权限">
          <div class="permission-panel">
            <div v-if="editingSuper" class="super-hint">
              超级管理员固定拥有全部菜单与操作权限，不能取消。
            </div>
            <div class="panel-toolbar">
              <span class="panel-count">
                菜单 <strong>{{ form.menus.length }}</strong> / {{ allMenuPermissionKeys.length }} ·
                操作 <strong>{{ form.permissions.length }}</strong> /
                {{ allPermissionKeys.length }}
              </span>
              <div class="panel-actions">
                <ElButton
                  link
                  type="primary"
                  size="small"
                  :disabled="editingSuper"
                  @click="selectAllPermissions"
                  >全选</ElButton
                >
                <ElButton
                  link
                  type="info"
                  size="small"
                  :disabled="editingSuper"
                  @click="clearPermissions"
                  >清空</ElButton
                >
                <ElButton link size="small" @click="toggleExpandAll">
                  {{ allExpanded ? '全部收起' : '全部展开' }}
                </ElButton>
              </div>
            </div>

            <div class="permission-tree">
              <div
                v-for="section in permissionMenuSections"
                :key="section.key"
                class="tree-section"
                :class="{ 'is-group': !!section.label }"
              >
                <div
                  v-if="section.label"
                  class="tree-group-row is-expandable"
                  :title="section.desc"
                  @click="handleGroupRowClick($event, section)"
                >
                  <button
                    type="button"
                    class="tree-toggle"
                    :class="{ 'is-expanded': isGroupExpanded(section) }"
                    :aria-label="isGroupExpanded(section) ? '收起' : '展开'"
                    @click.stop="toggleGroupExpand(section.key)"
                  >
                    <ElIcon><ArrowRight /></ElIcon>
                  </button>
                  <ElCheckbox
                    :model-value="isSectionAllSelected(section)"
                    :indeterminate="isSectionIndeterminate(section)"
                    :disabled="editingSuper"
                    class="tree-group-check"
                    @change="(checked) => toggleSection(section, !!checked)"
                  >
                    {{ section.label }}
                  </ElCheckbox>
                  <span class="tree-menu-spacer"></span>
                  <span class="action-count"
                    >{{ selectedSectionMenuCount(section) }}/{{ section.menus.length }}</span
                  >
                </div>

                <template v-if="!section.label || isGroupExpanded(section)">
                  <div
                    v-for="node in section.menus"
                    :key="node.key"
                    class="tree-node"
                    :class="{ 'is-expanded': expandedMenus.includes(node.key) }"
                  >
                    <div
                      class="tree-menu-row"
                      :class="{ 'is-expandable': node.actions.length > 0 }"
                      :title="node.desc"
                      @click="handleMenuRowClick($event, node)"
                    >
                      <button
                        type="button"
                        class="tree-toggle"
                        :class="{ 'is-placeholder': !node.actions.length }"
                        :disabled="!node.actions.length"
                        @click.stop="toggleMenuExpand(node.key)"
                      >
                        <ElIcon v-if="node.actions.length"><ArrowRight /></ElIcon>
                      </button>
                      <ElCheckbox
                        :model-value="form.menus.includes(node.key)"
                        :disabled="editingSuper"
                        class="tree-menu-check"
                        @change="(checked) => toggleMenu(node, !!checked)"
                      >
                        {{ node.label }}
                      </ElCheckbox>
                      <span class="tree-menu-spacer"></span>
                      <div v-if="node.actions.length" class="tree-menu-side">
                        <span class="action-count"
                          >{{ selectedActionCount(node) }}/{{ node.actions.length }}</span
                        >
                        <ElCheckbox
                          :model-value="isMenuAllSelected(node)"
                          :indeterminate="isMenuIndeterminate(node)"
                          :disabled="editingSuper"
                          @change="(checked) => toggleMenuActions(node, !!checked)"
                        >
                          全选
                        </ElCheckbox>
                      </div>
                    </div>

                    <div
                      v-if="node.actions.length && expandedMenus.includes(node.key)"
                      class="tree-children"
                    >
                      <ElCheckboxGroup
                        :model-value="selectedActionKeys(node)"
                        :disabled="editingSuper"
                        class="tree-action-list"
                        @change="(keys) => handleActionChange(node, keys)"
                      >
                        <ElCheckbox
                          v-for="action in node.actions"
                          :key="action.key"
                          :value="action.key"
                          :title="action.desc"
                          class="tree-action-item"
                        >
                          {{ action.label }}
                        </ElCheckbox>
                      </ElCheckboxGroup>
                    </div>
                  </div>
                </template>
              </div>
            </div>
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
  import { ArrowRight, Lock, Plus } from '@element-plus/icons-vue'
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
    allMenuPermissionKeys,
    allPermissionKeys,
    normalizeMenuKeys,
    normalizePermissionKeys,
    permissionMenuNodes,
    permissionMenuSections,
    type PermissionMenuNode,
    type PermissionMenuSection
  } from '@/config/permissions'
  import { useUserStore } from '@/store/modules/user'

  defineOptions({ name: 'Roles' })

  const userStore = useUserStore()
  const loading = ref(false)
  const saving = ref(false)
  const roles = ref<ManagedRole[]>([])

  const currentPage = ref(1)
  const pageSize = ref(10)

  const pagedRoles = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value
    return roles.value.slice(start, start + pageSize.value)
  })

  watch(pageSize, () => {
    currentPage.value = 1
  })

  const loadRoles = async () => {
    loading.value = true
    try {
      const result = await fetchManagedRoles()
      roles.value = result.roles
      const maxPage = Math.max(1, Math.ceil(result.roles.length / pageSize.value))
      if (currentPage.value > maxPage) currentPage.value = maxPage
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
    permissions: [] as string[],
    menus: [] as string[]
  })

  const editingSuper = computed(
    () => dialogMode.value === 'edit' && editingRole.value?.isSuper === true
  )

  /* --------------------------------- 权限树 --------------------------------- */

  const expandedMenus = ref<string[]>([])
  const collapsedGroups = ref<string[]>([])

  const actionMenus = permissionMenuNodes.filter((node) => node.actions.length > 0)
  const groupSections = permissionMenuSections.filter((section) => !!section.label)

  const isGroupExpanded = (section: PermissionMenuSection) =>
    !collapsedGroups.value.includes(section.key)

  const allExpanded = computed(
    () =>
      actionMenus.length > 0 &&
      actionMenus.every((node) => expandedMenus.value.includes(node.key)) &&
      groupSections.every((section) => isGroupExpanded(section))
  )

  const defaultExpandedMenus = () => {
    expandedMenus.value = actionMenus.map((node) => node.key)
    collapsedGroups.value = []
  }

  const toggleGroupExpand = (key: string) => {
    collapsedGroups.value = collapsedGroups.value.includes(key)
      ? collapsedGroups.value.filter((item) => item !== key)
      : [...collapsedGroups.value, key]
  }

  const handleGroupRowClick = (event: MouseEvent, section: PermissionMenuSection) => {
    if (!section.label) return
    const target = event.target as HTMLElement | null
    if (target?.closest('.el-checkbox')) return
    toggleGroupExpand(section.key)
  }

  const toggleMenuExpand = (key: string) => {
    expandedMenus.value = expandedMenus.value.includes(key)
      ? expandedMenus.value.filter((item) => item !== key)
      : [...expandedMenus.value, key]
  }

  const handleMenuRowClick = (event: MouseEvent, node: PermissionMenuNode) => {
    if (!node.actions.length) return
    const target = event.target as HTMLElement | null
    if (target?.closest('.el-checkbox')) return
    toggleMenuExpand(node.key)
  }

  const toggleExpandAll = () => {
    if (allExpanded.value) {
      expandedMenus.value = []
      collapsedGroups.value = groupSections.map((section) => section.key)
      return
    }
    expandedMenus.value = actionMenus.map((node) => node.key)
    collapsedGroups.value = []
  }

  const nodeActionKeys = (node: PermissionMenuNode) => node.actions.map((action) => action.key)

  const sectionMenuKeys = (section: PermissionMenuSection) => section.menus.map((node) => node.key)

  const sectionPermissionKeys = (section: PermissionMenuSection) =>
    section.menus.flatMap((node) => nodeActionKeys(node))

  const selectedSectionMenuCount = (section: PermissionMenuSection) =>
    sectionMenuKeys(section).filter((key) => form.menus.includes(key)).length

  const isSectionAllSelected = (section: PermissionMenuSection) => {
    const menus = sectionMenuKeys(section)
    const permissions = sectionPermissionKeys(section)
    return (
      menus.every((key) => form.menus.includes(key)) &&
      permissions.every((key) => form.permissions.includes(key))
    )
  }

  const isSectionIndeterminate = (section: PermissionMenuSection) => {
    if (isSectionAllSelected(section)) return false
    return (
      sectionMenuKeys(section).some((key) => form.menus.includes(key)) ||
      sectionPermissionKeys(section).some((key) => form.permissions.includes(key))
    )
  }

  const toggleSection = (section: PermissionMenuSection, checked: boolean) => {
    if (editingSuper.value) return
    const menus = sectionMenuKeys(section)
    const permissions = sectionPermissionKeys(section)
    if (checked) {
      form.menus = normalizeMenuKeys([...form.menus, ...menus])
      form.permissions = normalizePermissionKeys([...form.permissions, ...permissions])
      return
    }
    const menuSet = new Set(menus)
    const permissionSet = new Set(permissions)
    form.menus = form.menus.filter((key) => !menuSet.has(key))
    form.permissions = form.permissions.filter((key) => !permissionSet.has(key))
  }

  const selectedActionKeys = (node: PermissionMenuNode) =>
    normalizePermissionKeys(form.permissions).filter((key) =>
      node.actions.some((action) => action.key === key)
    )

  const selectedActionCount = (node: PermissionMenuNode) => selectedActionKeys(node).length

  const isMenuAllSelected = (node: PermissionMenuNode) =>
    node.actions.length > 0 && selectedActionCount(node) === node.actions.length

  const isMenuIndeterminate = (node: PermissionMenuNode) => {
    const count = selectedActionCount(node)
    return count > 0 && count < node.actions.length
  }

  const ensureMenuSelected = (key: string) => {
    if (!form.menus.includes(key)) form.menus = normalizeMenuKeys([...form.menus, key])
  }

  const toggleMenu = (node: PermissionMenuNode, checked: boolean) => {
    if (editingSuper.value) return
    if (checked) {
      ensureMenuSelected(node.key)
      return
    }
    form.menus = form.menus.filter((key) => key !== node.key)
    const keys = new Set(nodeActionKeys(node))
    form.permissions = form.permissions.filter((key) => !keys.has(key))
  }

  const toggleMenuActions = (node: PermissionMenuNode, checked: boolean) => {
    if (editingSuper.value) return
    const keys = nodeActionKeys(node)
    if (checked) {
      ensureMenuSelected(node.key)
      form.permissions = normalizePermissionKeys([...form.permissions, ...keys])
      return
    }
    const keySet = new Set(keys)
    form.permissions = form.permissions.filter((key) => !keySet.has(key))
  }

  const handleActionChange = (
    node: PermissionMenuNode,
    values: Array<string | number | boolean>
  ) => {
    if (editingSuper.value) return
    const selected = values.filter((value): value is string => typeof value === 'string')
    const nodeKeys = new Set(nodeActionKeys(node))
    const rest = form.permissions.filter((key) => !nodeKeys.has(key))
    form.permissions = normalizePermissionKeys([...rest, ...selected])
    if (selected.length > 0) ensureMenuSelected(node.key)
  }

  const selectAllPermissions = () => {
    if (editingSuper.value) return
    form.menus = [...allMenuPermissionKeys]
    form.permissions = [...allPermissionKeys]
  }

  const clearPermissions = () => {
    if (editingSuper.value) return
    form.menus = []
    form.permissions = []
  }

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
    form.menus = []
    defaultExpandedMenus()
    dialogVisible.value = true
  }

  const openEdit = (role: ManagedRole) => {
    editingRole.value = role
    dialogMode.value = 'edit'
    form.name = role.name
    form.code = role.code
    form.description = role.description
    form.permissions = [...role.permissions]
    form.menus = [...role.menus]
    defaultExpandedMenus()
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
          permissions: normalizePermissionKeys(form.permissions),
          menus: normalizeMenuKeys(form.menus)
        })
        ElMessage.success('角色已新增')
      } else if (editingRole.value) {
        await updateManagedRole(editingRole.value.id, {
          name: form.name.trim(),
          description: form.description.trim(),
          permissions: editingRole.value.isSuper
            ? undefined
            : normalizePermissionKeys(form.permissions),
          menus: editingRole.value.isSuper ? undefined : normalizeMenuKeys(form.menus)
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

  .table-card {
    padding: 16px 20px 14px;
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

    .role-table thead th {
      position: sticky;
      top: 60px;
      z-index: 20;
      box-shadow: 0 1px 0 var(--art-gray-200);
    }
  }

  .role-table {
    width: 100%;
    min-width: 720px;
    border-collapse: collapse;
  }

  .role-table th {
    padding: 10px 12px;
    font-size: 12px;
    font-weight: 600;
    color: var(--art-gray-500);
    text-align: left;
    white-space: nowrap;
    background: var(--art-gray-50);
  }

  .role-table th:first-child {
    border-radius: 8px 0 0 8px;
  }

  .role-table th:last-child {
    border-radius: 0 8px 8px 0;
  }

  .role-table th.col-name {
    width: 240px;
  }

  .role-table th.col-code {
    width: 180px;
  }

  .role-table th.col-actions {
    width: 120px;
  }

  .role-table td {
    padding: 14px 12px;
    font-size: 13px;
    color: var(--art-gray-700);
    vertical-align: middle;
    border-bottom: 1px solid var(--art-gray-100);
  }

  .role-table tbody tr:last-child td {
    border-bottom: none;
  }

  .role-table tbody tr:hover td {
    background: color-mix(in srgb, var(--el-color-primary) 3%, transparent);
  }

  .role-name-cell {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .role-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--art-gray-900);
  }

  .role-lock {
    font-size: 13px;
    color: var(--art-gray-400);
  }

  .cell-text {
    font-size: 13px;
    color: var(--art-gray-600);
    white-space: nowrap;
  }

  .desc-text {
    display: block;
    max-width: 100%;
    overflow: hidden;
    font-size: 13px;
    color: var(--art-gray-500);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .row-actions {
    display: flex;
    gap: 4px;
  }

  .row-actions .el-button {
    margin-left: 0;
  }

  .pagination-row {
    display: flex;
    justify-content: flex-end;
    padding-top: 14px;
  }

  .form-row {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  .permission-panel {
    width: 100%;
  }

  .super-hint {
    margin-bottom: 8px;
    font-size: 12px;
    color: #6549d8;
  }

  .panel-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
  }

  .panel-count {
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .panel-count strong {
    font-weight: 600;
    color: var(--el-color-primary);
  }

  .panel-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 8px;
    align-items: center;
    margin-left: auto;
  }

  .panel-actions .el-button {
    margin-left: 0;
  }

  .permission-tree {
    max-height: 360px;
    overflow-y: auto;
  }

  .tree-section + .tree-section {
    border-top: 1px solid var(--art-gray-100);
  }

  .tree-node + .tree-node {
    border-top: 1px solid var(--art-gray-100);
  }

  .tree-group-row {
    display: flex;
    gap: 8px;
    align-items: center;
    min-height: 38px;
    padding: 4px 10px 4px 24px;
    background: var(--art-gray-50);
    border-bottom: 1px solid var(--art-gray-100);
  }

  .tree-group-row.is-expandable {
    cursor: pointer;
  }

  .tree-group-row:hover {
    background: color-mix(in srgb, var(--el-color-primary) 3%, var(--art-gray-50));
  }

  .tree-group-check {
    flex: none;
    height: auto;
    margin-right: 0;
  }

  .tree-group-check :deep(.el-checkbox__label) {
    padding-left: 8px;
    font-size: 13px;
    font-weight: 500;
    color: var(--art-gray-700);
  }

  .tree-group-check.is-checked :deep(.el-checkbox__label) {
    color: var(--el-color-primary);
  }

  .tree-section.is-group .tree-node {
    padding-left: 14px;
  }

  .tree-menu-row {
    display: flex;
    gap: 8px;
    align-items: center;
    min-height: 44px;
    padding: 6px 10px;
  }

  .tree-menu-row.is-expandable {
    cursor: pointer;
  }

  .tree-menu-row:hover {
    background: color-mix(in srgb, var(--el-color-primary) 3%, transparent);
  }

  .tree-toggle {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    padding: 0;
    color: var(--art-gray-400);
    cursor: pointer;
    background: transparent;
    border: none;
    border-radius: 6px;
    transition:
      color 0.2s ease,
      background-color 0.2s ease;
  }

  .tree-toggle:hover:not(:disabled) {
    color: var(--el-color-primary);
    background: color-mix(in srgb, var(--el-color-primary) 10%, transparent);
  }

  .tree-toggle:disabled,
  .tree-toggle.is-placeholder {
    visibility: hidden;
  }

  .tree-toggle .el-icon {
    transition: transform 0.2s ease;
  }

  .tree-node.is-expanded .tree-toggle .el-icon,
  .tree-toggle.is-expanded .el-icon {
    transform: rotate(90deg);
  }

  .tree-menu-check {
    flex: none;
    height: auto;
    margin-right: 0;
  }

  .tree-menu-check :deep(.el-checkbox__label) {
    padding-left: 8px;
    font-size: 13px;
    font-weight: 500;
    color: var(--art-gray-800);
  }

  .tree-menu-check.is-checked :deep(.el-checkbox__label) {
    color: var(--el-color-primary);
  }

  .tree-menu-spacer {
    flex: 1;
    min-width: 0;
  }

  .tree-menu-side {
    display: flex;
    flex: none;
    gap: 10px;
    align-items: center;
  }

  .action-count {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .tree-menu-side :deep(.el-checkbox) {
    height: auto;
    margin-right: 0;
  }

  .tree-menu-side :deep(.el-checkbox__label) {
    padding-left: 6px;
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .tree-children {
    padding: 0 8px 8px 40px;
  }

  .tree-action-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 100%;
  }

  .tree-action-list :deep(.el-checkbox) {
    display: flex;
    align-items: center;
    width: 100%;
    height: 32px;
    padding: 0 8px;
    margin-right: 0;
    white-space: normal;
    background: transparent;
    border: none;
    border-radius: 6px;
  }

  .tree-action-list :deep(.el-checkbox:hover) {
    background: color-mix(in srgb, var(--el-color-primary) 4%, transparent);
  }

  .tree-action-list :deep(.el-checkbox__label) {
    padding-left: 8px;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.3;
    color: var(--art-gray-700);
    white-space: nowrap;
  }

  .tree-action-list :deep(.el-checkbox.is-checked .el-checkbox__label) {
    color: var(--el-color-primary);
  }

  .mobile-role-list {
    display: none;
  }

  @media (width <= 800px) {
    .roles-page {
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

    .table-card {
      padding: 14px 12px 12px;
    }

    .table-scroll {
      display: none;
    }

    .mobile-role-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mobile-role-card {
      padding: 12px;
      background: var(--default-box-color);
      border: 1px solid var(--art-gray-200);
      border-radius: 12px;
    }

    .mobile-role-head {
      display: flex;
      gap: 8px;
      align-items: center;
      justify-content: space-between;
    }

    .mobile-role-head .role-name {
      font-size: 14px;
      font-weight: 600;
      color: var(--art-gray-900);
    }

    .role-code-pill {
      flex: none;
      padding: 2px 6px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      color: var(--art-gray-500);
      background: var(--art-gray-100);
      border-radius: 6px;
    }

    .mobile-role-desc {
      margin: 8px 0 0;
      font-size: 12px;
      line-height: 1.55;
      color: var(--art-gray-600);
      word-break: break-word;
    }

    .mobile-role-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
      padding-top: 8px;
      margin-top: 8px;
      border-top: 1px solid var(--art-gray-100);
    }

    .mobile-role-actions .el-button {
      margin-left: 0;
    }

    .pagination-row {
      flex-wrap: wrap;
      justify-content: center;
    }

    .pagination-row :deep(.el-pagination) {
      flex-wrap: wrap;
      row-gap: 6px;
      justify-content: center;
    }
  }

  @media (width <= 640px) {
    .form-row {
      grid-template-columns: 1fr;
      gap: 0;
    }

    .tree-children {
      padding-left: 28px;
    }
  }
</style>
