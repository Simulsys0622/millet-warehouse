import request from '@/utils/http'
import type { InventoryForm, InventoryItem } from '@/types/inventory'

/**
 * 库存管理接口
 * 数据由 millet-warehouse-server（Fastify + SQLite）提供。
 * 错误交由页面 / store 统一用 ElMessage 展示，所以这里关闭 axios 封装的自动错误提示。
 */

export function fetchInventoryList() {
  return request.get<InventoryItem[]>({
    url: '/api/inventory',
    showErrorMessage: false
  })
}

export function createInventoryItem(data: InventoryForm) {
  return request.post<InventoryItem>({
    url: '/api/inventory',
    data,
    showErrorMessage: false
  })
}

export function updateInventoryItem(id: string, data: InventoryForm) {
  return request.put<InventoryItem>({
    url: `/api/inventory/${id}`,
    data,
    showErrorMessage: false
  })
}

export function deleteInventoryItem(id: string) {
  return request.del<null>({
    url: `/api/inventory/${id}`,
    showErrorMessage: false
  })
}

export function resetInventoryDemo() {
  return request.post<InventoryItem[]>({
    url: '/api/inventory/reset-demo',
    showErrorMessage: false
  })
}
