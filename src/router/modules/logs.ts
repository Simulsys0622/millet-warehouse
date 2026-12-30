import { AppRouteRecord } from '@/types/router'

/** 操作日志：库存、销售、资料与账号权限操作记录 */
export const logsRoutes: AppRouteRecord = {
  path: '/logs',
  name: 'Logs',
  component: '/logs/index',
  meta: {
    title: '操作日志',
    icon: 'ri:file-list-3-line',
    menuPermission: 'menu:logs'
  }
}
