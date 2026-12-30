import { AppRouteRecord } from '@/types/router'

/** 角色管理：角色列表与权限配置（仅管理员可见） */
export const rolesRoutes: AppRouteRecord = {
  path: '/roles',
  name: 'Roles',
  component: '/roles/index',
  meta: {
    title: '角色管理',
    icon: 'ri:user-settings-line',
    roles: ['R_SUPER', 'R_ADMIN']
  }
}
