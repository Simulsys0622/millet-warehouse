<!-- 操作日志：记录库存、销售、资料与账号权限操作 -->
<template>
  <div class="logs-page">
    <header class="page-heading">
      <div>
        <h2 class="page-title">操作日志</h2>
        <p class="page-subtitle">
          记录入库、售出、商品修改、资料维护与账号权限等操作，便于追溯误操作与变更历史
        </p>
      </div>
      <ElButton :icon="Refresh" :loading="loading" @click="loadLogs">刷新</ElButton>
    </header>

    <div class="art-card sticky-panel">
      <div class="filter-card">
        <div class="filter-main">
          <ElInput
            v-model="filters.keyword"
            class="keyword-input"
            clearable
            placeholder="搜索操作内容、对象或操作人"
            :prefix-icon="Search"
          />
          <ElSelect v-model="filters.module" class="filter-select" clearable placeholder="全部模块">
            <ElOption
              v-for="item in moduleOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
          <div class="date-range">
            <ElDatePicker
              v-model="filters.dateRange"
              type="daterange"
              value-format="YYYY-MM-DD"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              unlink-panels
            />
          </div>
          <ElButton @click="resetFilters">重置筛选</ElButton>
        </div>
      </div>
    </div>

    <div class="art-card table-card">
      <div class="table-toolbar">
        <div class="table-caption">
          <span>操作记录</span>
          <span class="count-badge">{{ total }}</span>
        </div>
        <span class="toolbar-hint">按操作时间倒序排列</span>
      </div>

      <div v-if="loading && logs.length === 0" class="loading-placeholder">日志加载中…</div>

      <template v-else-if="logs.length">
        <div class="table-scroll">
          <table class="log-table">
            <thead>
              <tr>
                <th class="col-time">时间</th>
                <th class="col-operator">操作人</th>
                <th class="col-module">模块</th>
                <th class="col-action">操作</th>
                <th>内容</th>
                <th class="col-detail">详情</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="log in logs" :key="log.id">
                <td>
                  <span class="time-text">{{ formatDateTime(log.createdAt) }}</span>
                </td>
                <td>
                  <div class="operator-cell">
                    <span class="operator-name">{{ log.displayName || '系统' }}</span>
                    <span class="operator-username">@{{ log.username || 'system' }}</span>
                  </div>
                </td>
                <td>
                  <span class="module-tag" :class="`module-${log.module}`">{{
                    moduleLabel(log.module)
                  }}</span>
                </td>
                <td>
                  <span class="action-tag" :class="`action-${log.action}`">{{
                    actionLabel(log.action)
                  }}</span>
                </td>
                <td>
                  <span class="summary-text" :title="log.summary">{{ log.summary }}</span>
                </td>
                <td>
                  <ElButton
                    v-if="log.detail"
                    link
                    type="primary"
                    size="small"
                    @click="openDetail(log)"
                    >查看</ElButton
                  >
                  <span v-else class="muted">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="mobile-log-list">
          <article v-for="log in logs" :key="log.id" class="mobile-log-card">
            <div class="mobile-log-head">
              <div class="mobile-log-tags">
                <span class="module-tag" :class="`module-${log.module}`">{{
                  moduleLabel(log.module)
                }}</span>
                <span class="action-tag" :class="`action-${log.action}`">{{
                  actionLabel(log.action)
                }}</span>
              </div>
              <span class="mobile-log-time">{{ formatDateTime(log.createdAt) }}</span>
            </div>
            <p class="mobile-log-summary">{{ log.summary }}</p>
            <div class="mobile-log-foot">
              <span class="operator-cell">
                <span class="operator-name">{{ log.displayName || '系统' }}</span>
                <span class="operator-username">@{{ log.username || 'system' }}</span>
              </span>
              <ElButton v-if="log.detail" link type="primary" size="small" @click="openDetail(log)"
                >查看详情</ElButton
              >
            </div>
          </article>
        </div>

        <div class="pagination-row">
          <ElPagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :total="total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            background
          />
        </div>
      </template>

      <ElEmpty v-else description="暂无操作日志" :image-size="88">
        <ElButton v-if="hasActiveFilters" @click="resetFilters">重置筛选</ElButton>
      </ElEmpty>
    </div>

    <ElDialog
      v-model="detailVisible"
      title="操作详情"
      width="min(620px, 94vw)"
      align-center
      destroy-on-close
    >
      <div v-if="activeLog" class="log-detail">
        <div class="detail-meta">
          <span class="module-tag" :class="`module-${activeLog.module}`">{{
            moduleLabel(activeLog.module)
          }}</span>
          <span class="action-tag" :class="`action-${activeLog.action}`">{{
            actionLabel(activeLog.action)
          }}</span>
          <span class="detail-time">{{ formatDateTime(activeLog.createdAt) }}</span>
        </div>
        <p class="detail-summary">{{ activeLog.summary }}</p>
        <p class="detail-operator">
          操作人：{{ activeLog.displayName || '系统' }}（@{{ activeLog.username || 'system' }}）
        </p>

        <div v-if="detailBefore.length > 0 || detailAfter.length > 0" class="detail-compare">
          <div class="detail-pane">
            <div class="pane-title">变更前</div>
            <dl class="detail-list">
              <template v-for="item in detailBefore" :key="item.key">
                <dt>{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
              </template>
            </dl>
          </div>
          <div class="detail-pane is-after">
            <div class="pane-title">变更后</div>
            <dl class="detail-list">
              <template v-for="item in detailAfter" :key="item.key">
                <dt>{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
              </template>
            </dl>
          </div>
        </div>

        <dl v-if="generalPairs.length > 0" class="detail-list detail-list-single">
          <template v-for="item in generalPairs" :key="item.key">
            <dt>{{ item.label }}</dt>
            <dd>{{ item.value }}</dd>
          </template>
        </dl>

        <p v-if="detailRaw" class="detail-raw">{{ detailRaw }}</p>
      </div>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { Refresh, Search } from '@element-plus/icons-vue'
  import { fetchOperationLogs, type OperationLogItem } from '@/api/logs'
  import { menuLabelMap, permissionLabelMap } from '@/config/permissions'
  import { formatDateTime } from '@/utils/inventory'

  defineOptions({ name: 'Logs' })

  const moduleOptions = [
    { value: 'inventory', label: '可出售库存' },
    { value: 'collection', label: '个人收藏' },
    { value: 'merch', label: '周边' },
    { value: 'sales', label: '销售' },
    { value: 'master-data', label: '资料' },
    { value: 'users', label: '账号' },
    { value: 'roles', label: '角色' }
  ]

  const moduleLabels: Record<string, string> = Object.fromEntries(
    moduleOptions.map((item) => [item.value, item.label])
  )

  const actionLabels: Record<string, string> = {
    create: '新增',
    update: '编辑',
    delete: '删除',
    stock_in: '入库',
    remove: '移出库存',
    sale: '售出',
    cancel_sale: '撤销售出',
    reorder: '调整顺序',
    reset_password: '重置密码'
  }

  const fieldLabels: Record<string, string> = {
    inventoryItemId: '商品 ID',
    targetName: '操作对象',
    quantity: '数量',
    unitPrice: '单价',
    totalAmount: '合计金额',
    channel: '渠道',
    buyer: '买家',
    note: '备注',
    soldAt: '售出时间',
    beforeStock: '变更前库存',
    afterStock: '变更后库存',
    stock: '库存',
    price: '售价',
    status: '状态',
    ip: 'IP',
    category: '品类',
    role: '角色',
    name: '名称',
    description: '描述',
    menus: '菜单权限',
    permissions: '操作权限',
    code: '编码',
    displayName: '显示名称',
    username: '登录账号',
    version: '版本',
    passwordChanged: '重置密码',
    sku: 'SKU',
    sortOrder: '排序'
  }

  const moduleLabel = (value: string) => moduleLabels[value] || value || '系统'
  const actionLabel = (value: string) => actionLabels[value] || value || '操作'

  const filters = reactive<{
    keyword: string
    module: string
    dateRange: [string, string] | null
  }>({
    keyword: '',
    module: '',
    dateRange: null
  })

  const logs = ref<OperationLogItem[]>([])
  const total = ref(0)
  const loading = ref(false)
  const currentPage = ref(1)
  const pageSize = ref(20)

  const hasActiveFilters = computed(
    () => !!filters.keyword.trim() || !!filters.module || !!filters.dateRange?.length
  )

  const loadLogs = async () => {
    if (filterTimer) {
      clearTimeout(filterTimer)
      filterTimer = undefined
    }
    loading.value = true
    try {
      const result = await fetchOperationLogs({
        current: currentPage.value,
        size: pageSize.value,
        keyword: filters.keyword.trim() || undefined,
        module: filters.module || undefined,
        startDate: filters.dateRange?.[0] || undefined,
        endDate: filters.dateRange?.[1] || undefined
      })
      logs.value = result.items
      total.value = result.total
      const maxPage = Math.max(1, Math.ceil(result.total / pageSize.value))
      if (currentPage.value > maxPage) {
        currentPage.value = maxPage
      }
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      loading.value = false
    }
  }

  let filterTimer: ReturnType<typeof setTimeout> | undefined
  const scheduleLoad = (delay = 0) => {
    if (filterTimer) clearTimeout(filterTimer)
    filterTimer = setTimeout(() => {
      filterTimer = undefined
      void loadLogs()
    }, delay)
  }

  watch(
    filters,
    () => {
      if (currentPage.value !== 1) currentPage.value = 1
      scheduleLoad(300)
    },
    { deep: true }
  )

  watch([currentPage, pageSize], () => {
    scheduleLoad()
  })

  onBeforeUnmount(() => {
    if (filterTimer) clearTimeout(filterTimer)
  })

  const resetFilters = () => {
    filters.keyword = ''
    filters.module = ''
    filters.dateRange = null
  }

  /* --------------------------------- 详情展示 -------------------------------- */

  const detailVisible = ref(false)
  const activeLog = ref<OperationLogItem | null>(null)

  const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)

  const formatPermissionValue = (value: unknown) => {
    if (value === null || value === undefined || value === '') return '—'
    if (typeof value === 'boolean') return value ? '是' : '否'
    if (typeof value === 'string') {
      const text = value.trim()
      if (!text) return '—'
      if (/^\d{4}-\d{2}-\d{2}T/.test(text)) return formatDateTime(text)
      if (text === 'on_sale') return '在售'
      if (text === 'off_shelf') return '下架'
      if (text.startsWith('[') && text.endsWith(']')) {
        try {
          const parsed = JSON.parse(text) as unknown[]
          if (Array.isArray(parsed)) {
            if (parsed.length === 0) return '无'
            return parsed
              .map((item) => {
                const key = String(item)
                return menuLabelMap[key] || permissionLabelMap[key] || key
              })
              .join('、')
          }
        } catch {
          return text
        }
      }
      return text
    }
    if (Array.isArray(value)) {
      if (value.length === 0) return '无'
      return value.map((item) => String(item)).join('、')
    }
    if (typeof value === 'number') return String(value)
    return JSON.stringify(value)
  }

  const toPairs = (record: Record<string, unknown>) =>
    Object.entries(record).map(([key, value]) => ({
      key,
      label: fieldLabels[key] || key,
      value: formatPermissionValue(value)
    }))

  const detailRecord = computed(() =>
    isRecord(activeLog.value?.detail) ? activeLog.value?.detail : null
  )

  const detailBefore = computed(() => {
    const detail = detailRecord.value
    return detail && isRecord(detail.before) ? toPairs(detail.before) : []
  })

  const detailAfter = computed(() => {
    const detail = detailRecord.value
    return detail && isRecord(detail.after) ? toPairs(detail.after) : []
  })

  const generalPairs = computed(() => {
    const detail = detailRecord.value
    if (!detail) return []
    return toPairs(
      Object.fromEntries(
        Object.entries(detail).filter(([key]) => key !== 'before' && key !== 'after')
      )
    )
  })

  const detailRaw = computed(() => {
    const detail = activeLog.value?.detail
    if (detail === null || detail === undefined || detail === '') return ''
    if (typeof detail === 'string') return detail
    if (!isRecord(detail) && !Array.isArray(detail)) return String(detail)
    return ''
  })

  const openDetail = (log: OperationLogItem) => {
    activeLog.value = log
    detailVisible.value = true
  }

  onMounted(loadLogs)
</script>

<style scoped>
  .logs-page {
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
    width: 260px;
  }

  .filter-select {
    width: 140px;
  }

  .date-range {
    flex: 0 0 300px;
    width: 300px;
    min-width: 0;
  }

  .date-range :deep(.el-date-editor) {
    box-sizing: border-box;
    width: 100% !important;
    min-width: 0;
  }

  .filter-main :deep(.el-button) {
    flex-shrink: 0;
    margin-left: 0;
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

  .toolbar-hint {
    font-size: 12px;
    color: var(--art-gray-400);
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

  @media (width >= 1140px) {
    .table-scroll {
      overflow: visible;
    }

    .log-table thead th {
      position: sticky;
      top: 126px;
      z-index: 20;
      box-shadow: 0 1px 0 var(--art-gray-200);
    }
  }

  .log-table {
    width: 100%;
    min-width: 860px;
    border-collapse: collapse;
  }

  .log-table th {
    padding: 10px 12px;
    font-size: 12px;
    font-weight: 600;
    color: var(--art-gray-500);
    text-align: left;
    white-space: nowrap;
    background: var(--art-gray-50);
  }

  .log-table th:first-child {
    border-radius: 8px 0 0 8px;
  }

  .log-table th:last-child {
    border-radius: 0 8px 8px 0;
  }

  .log-table th.col-time {
    width: 150px;
  }

  .log-table th.col-operator {
    width: 150px;
  }

  .log-table th.col-module {
    width: 90px;
  }

  .log-table th.col-action {
    width: 100px;
  }

  .log-table th.col-detail {
    width: 80px;
  }

  .log-table td {
    padding: 12px;
    font-size: 13px;
    color: var(--art-gray-700);
    vertical-align: middle;
    border-bottom: 1px solid var(--art-gray-100);
  }

  .log-table tbody tr:last-child td {
    border-bottom: none;
  }

  .log-table tbody tr:hover td {
    background: color-mix(in srgb, var(--el-color-primary) 3%, transparent);
  }

  .time-text {
    font-size: 12px;
    color: var(--art-gray-500);
    white-space: nowrap;
  }

  .operator-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 110px;
  }

  .operator-name {
    font-size: 13px;
    font-weight: 500;
    color: var(--art-gray-800);
  }

  .operator-username {
    font-size: 11px;
    color: var(--art-gray-400);
  }

  .module-tag,
  .action-tag {
    display: inline-flex;
    align-items: center;
    height: 22px;
    padding: 0 8px;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;
    border-radius: 999px;
  }

  .module-tag {
    color: var(--art-gray-500);
    background: var(--art-gray-100);
  }

  .module-inventory {
    color: #1d74c9;
    background: rgb(60 154 232 / 13%);
  }

  .module-merch {
    color: #6549d8;
    background: rgb(116 88 232 / 12%);
  }

  .module-sales {
    color: #168a67;
    background: rgb(24 163 120 / 12%);
  }

  .module-master-data {
    color: #b26a00;
    background: rgb(232 134 26 / 14%);
  }

  .module-users {
    color: #0f7b8a;
    background: rgb(22 158 178 / 13%);
  }

  .module-roles {
    color: #b24578;
    background: rgb(219 94 156 / 13%);
  }

  .module-collection {
    color: #9a5b13;
    background: rgb(232 160 79 / 16%);
  }

  .action-tag {
    color: var(--art-gray-600);
    background: var(--art-gray-100);
  }

  .action-create,
  .action-sale {
    color: #168a67;
    background: rgb(24 163 120 / 12%);
  }

  .action-update,
  .action-reorder {
    color: #1d74c9;
    background: rgb(60 154 232 / 13%);
  }

  .action-stock_in {
    color: #0f7b8a;
    background: rgb(22 158 178 / 13%);
  }

  .action-delete,
  .action-cancel_sale {
    color: #c2413b;
    background: rgb(224 74 66 / 13%);
  }

  .action-remove,
  .action-reset_password {
    color: #b26a00;
    background: rgb(232 134 26 / 14%);
  }

  .summary-text {
    display: -webkit-box;
    overflow: hidden;
    font-size: 13px;
    line-height: 1.6;
    color: var(--art-gray-700);
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .muted {
    color: var(--art-gray-300);
  }

  .pagination-row {
    display: flex;
    justify-content: flex-end;
    padding-top: 14px;
  }

  .log-detail {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .detail-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .detail-time {
    margin-left: auto;
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .detail-summary {
    margin: 0;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.7;
    color: var(--art-gray-800);
  }

  .detail-operator {
    margin: 0;
    font-size: 12px;
    color: var(--art-gray-500);
  }

  .detail-compare {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  .detail-pane {
    padding: 12px 14px;
    background: var(--art-gray-50);
    border: 1px solid var(--art-gray-100);
    border-radius: 12px;
  }

  .detail-pane.is-after {
    background: color-mix(in srgb, var(--el-color-primary) 4%, var(--art-gray-50));
    border-color: color-mix(in srgb, var(--el-color-primary) 16%, transparent);
  }

  .pane-title {
    margin-bottom: 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--art-gray-600);
  }

  .detail-list {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 6px 12px;
    margin: 0;
    font-size: 12px;
  }

  .detail-list dt {
    color: var(--art-gray-500);
    white-space: nowrap;
  }

  .detail-list dd {
    margin: 0;
    color: var(--art-gray-800);
    word-break: break-word;
    white-space: pre-wrap;
  }

  .detail-list-single {
    padding: 12px 14px;
    background: var(--art-gray-50);
    border: 1px solid var(--art-gray-100);
    border-radius: 12px;
  }

  .detail-raw {
    padding: 12px 14px;
    margin: 0;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 1.6;
    color: var(--art-gray-700);
    white-space: pre-wrap;
    background: var(--art-gray-50);
    border-radius: 12px;
  }

  .mobile-log-list {
    display: none;
  }

  @media (width <= 800px) {
    .logs-page {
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
    .date-range {
      grid-column: 1 / -1;
      width: 100% !important;
    }

    .filter-select {
      grid-column: 1 / -1;
      width: 100% !important;
      min-width: 0;
    }

    .date-range :deep(.el-date-editor) {
      width: 100%;
    }

    .filter-main :deep(.el-button) {
      width: 100%;
      margin-left: 0;
    }

    .table-card {
      padding: 14px 12px 12px;
    }

    .table-scroll {
      display: none;
    }

    .mobile-log-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .mobile-log-card {
      padding: 12px;
      background: var(--default-box-color);
      border: 1px solid var(--art-gray-200);
      border-radius: 12px;
    }

    .mobile-log-head {
      display: flex;
      gap: 8px;
      align-items: center;
      justify-content: space-between;
    }

    .mobile-log-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }

    .mobile-log-time {
      flex: none;
      font-size: 11px;
      color: var(--art-gray-400);
    }

    .mobile-log-summary {
      margin: 8px 0 0;
      font-size: 13px;
      line-height: 1.55;
      color: var(--art-gray-800);
      word-break: break-word;
    }

    .mobile-log-foot {
      display: flex;
      gap: 8px;
      align-items: center;
      justify-content: space-between;
      padding-top: 8px;
      margin-top: 8px;
      border-top: 1px solid var(--art-gray-100);
    }

    .mobile-log-foot .el-button {
      margin-left: 0;
    }

    .pagination-row {
      flex-wrap: wrap;
      gap: 8px;
      justify-content: center;
      overflow-x: auto;
    }

    .pagination-row :deep(.el-pagination) {
      flex-wrap: wrap;
      row-gap: 6px;
      justify-content: center;
    }

    .detail-compare {
      grid-template-columns: 1fr;
    }

    .detail-meta {
      align-items: flex-start;
    }

    .detail-time {
      width: 100%;
      margin-left: 0;
    }
  }
</style>
