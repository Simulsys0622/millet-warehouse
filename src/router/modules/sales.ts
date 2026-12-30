import { AppRouteRecord } from '@/types/router'

/** 销售记录：售出明细与收入 */
export const salesRoutes: AppRouteRecord = {
  path: '/sales',
  name: 'Sales',
  component: '/sales/index',
  meta: {
    title: '销售记录',
    icon: 'ri:money-cny-circle-line',
    menuPermission: 'menu:sales'
  }
}
