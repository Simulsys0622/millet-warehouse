import { AppRouteRecord } from '@/types/router'
import { RoutesAlias } from '../routesAlias'
import { workbenchRoutes } from './workbench'
import { inventoryRoutes } from './inventory'
import { collectionRoutes } from './collection'
import { merchRoutes } from './merch'
import { salesRoutes } from './sales'
import { masterDataRoutes } from './master-data'
import { usersRoutes } from './users'
import { rolesRoutes } from './roles'
import { logsRoutes } from './logs'
import { profileRoutes } from './profile'

/** 库存中心：共享可出售库存与个人库存 */
const stockCenterRoutes: AppRouteRecord = {
  path: '/stock',
  name: 'StockCenter',
  component: RoutesAlias.Layout,
  meta: {
    title: '库存中心',
    icon: 'ri:archive-stack-line'
  },
  children: [inventoryRoutes, collectionRoutes]
}

/** 商品中心：周边档案与基础资料 */
const catalogCenterRoutes: AppRouteRecord = {
  path: '/catalog',
  name: 'CatalogCenter',
  component: RoutesAlias.Layout,
  meta: {
    title: '商品中心',
    icon: 'ri:store-3-line'
  },
  children: [merchRoutes, masterDataRoutes]
}

/** 系统管理：账号、角色与操作日志 */
const systemCenterRoutes: AppRouteRecord = {
  path: '/system',
  name: 'SystemCenter',
  component: RoutesAlias.Layout,
  meta: {
    title: '系统管理',
    icon: 'ri:settings-3-line'
  },
  children: [usersRoutes, rolesRoutes, logsRoutes]
}

/**
 * millet-warehouse 业务路由
 * 当前开放「工作台」「库存中心」「商品中心」「销售记录」「系统管理」五个一级菜单，
 * 个人中心通过右上角头像菜单进入、不在侧边栏显示。
 */
export const routeModules: AppRouteRecord[] = [
  workbenchRoutes,
  stockCenterRoutes,
  catalogCenterRoutes,
  salesRoutes,
  systemCenterRoutes,
  profileRoutes
]
