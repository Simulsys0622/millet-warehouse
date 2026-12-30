import { AppRouteRecord } from '@/types/router'

/** 角色管理：角色列表与权限配置 */
export const rolesRoutes: AppRouteRecord = {
  path: '/roles',
  name: 'Roles',
  component: '/roles/index',
  meta: {
    title: '角色管理',
    icon: 'ri:user-settings-line',
    menuPermission: 'menu:roles'
  }
}
