import { AppRouteRecord } from '@/types/router'

/** 周边管理：当前账号的周边档案 */
export const merchRoutes: AppRouteRecord = {
  path: '/merch',
  name: 'Merch',
  component: '/merch/index',
  meta: {
    title: '周边管理',
    icon: 'ri:shopping-bag-3-line',
    menuPermission: 'menu:merch'
  }
}
