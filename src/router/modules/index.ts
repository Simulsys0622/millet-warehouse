import { AppRouteRecord } from '@/types/router'
import { inventoryRoutes } from './inventory'

/**
 * millet-warehouse 业务路由
 * 第一阶段只开放「库存管理」一个菜单，其余模板示例路由暂不注册。
 */
export const routeModules: AppRouteRecord[] = [inventoryRoutes]
