import { AppRouteRecord } from '@/types/router'

/** 用户管理：账号列表、角色分配与密码重置（仅管理员可见） */
export const usersRoutes: AppRouteRecord = {
  path: '/users',
  name: 'Users',
  component: '/users/index',
  meta: {
    title: '用户管理',
    icon: 'ri:user-line',
    roles: ['R_SUPER', 'R_ADMIN']
  }
}
