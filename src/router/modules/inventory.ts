import { AppRouteRecord } from '@/types/router'

/**
 * 库存管理
 * 顶层叶子路由：RouteTransformer 会自动用布局容器包裹它，
 * 所以侧边栏只会显示一个可点击的「库存管理」菜单。
 */
export const inventoryRoutes: AppRouteRecord = {
  path: '/inventory',
  name: 'Inventory',
  component: '/inventory/index',
  meta: {
    title: '库存管理',
    icon: 'ri:archive-drawer-line',
    menuPermission: 'menu:inventory'
  }
}
