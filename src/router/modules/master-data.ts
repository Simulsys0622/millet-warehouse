import { AppRouteRecord } from '@/types/router'

/** 资料管理：维护品类、系列、角色三本字典 */
export const masterDataRoutes: AppRouteRecord = {
  path: '/master-data',
  name: 'MasterData',
  component: '/master-data/index',
  meta: {
    title: '资料管理',
    icon: 'ri:database-2-line',
    menuPermission: 'menu:master-data'
  }
}
