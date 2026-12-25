import { AppRouteRecord } from '@/types/router'
import { inventoryRoutes } from './inventory'
import { masterDataRoutes } from './master-data'
import { merchRoutes } from './merch'

/**
 * millet-warehouse 业务路由
 * 当前开放「库存管理」「周边管理」「资料管理」三个业务菜单。
 */
export const routeModules: AppRouteRecord[] = [inventoryRoutes, merchRoutes, masterDataRoutes]
