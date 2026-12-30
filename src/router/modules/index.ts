import { AppRouteRecord } from '@/types/router'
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

/**
 * millet-warehouse 业务路由
 * 当前开放「工作台」「库存管理」「周边管理」「销售记录」「资料管理」五个业务菜单，
 * 个人中心通过右上角头像菜单进入、不在侧边栏显示。
 */
export const routeModules: AppRouteRecord[] = [
  workbenchRoutes,
  inventoryRoutes,
  collectionRoutes,
  merchRoutes,
  salesRoutes,
  masterDataRoutes,
  usersRoutes,
  rolesRoutes,
  logsRoutes,
  profileRoutes
]
