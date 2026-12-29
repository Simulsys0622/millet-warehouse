import { AppRouteRecord } from '@/types/router'
import { workbenchRoutes } from './workbench'
import { inventoryRoutes } from './inventory'
import { merchRoutes } from './merch'
import { salesRoutes } from './sales'
import { masterDataRoutes } from './master-data'

/**
 * millet-warehouse 业务路由
 * 当前开放「工作台」「库存管理」「周边管理」「销售记录」「资料管理」五个业务菜单。
 */
export const routeModules: AppRouteRecord[] = [
  workbenchRoutes,
  inventoryRoutes,
  merchRoutes,
  salesRoutes,
  masterDataRoutes
]
