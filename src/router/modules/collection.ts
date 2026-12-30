import { AppRouteRecord } from '@/types/router'

/** 我的库存：每个账号独立的收藏库存，不参与出售 */
export const collectionRoutes: AppRouteRecord = {
  path: '/collection',
  name: 'Collection',
  component: '/collection/index',
  meta: {
    title: '我的库存',
    icon: 'ri:bookmark-heart-line',
    menuPermission: 'menu:inventory'
  }
}
