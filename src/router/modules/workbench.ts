import { AppRouteRecord } from '@/types/router'

/** 工作台：库存与收入概览 */
export const workbenchRoutes: AppRouteRecord = {
  path: '/workbench',
  name: 'Workbench',
  component: '/workbench/index',
  meta: {
    title: '工作台',
    icon: 'ri:dashboard-3-line',
    menuPermission: 'menu:workbench'
  }
}
