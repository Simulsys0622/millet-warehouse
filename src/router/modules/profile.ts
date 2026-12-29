import { AppRouteRecord } from '@/types/router'

/** 个人中心：通过右上角头像菜单进入，不在侧边栏显示 */
export const profileRoutes: AppRouteRecord = {
  path: '/profile',
  name: 'Profile',
  component: '/profile/index',
  meta: {
    title: '个人中心',
    icon: 'ri:user-line',
    isHide: true
  }
}
