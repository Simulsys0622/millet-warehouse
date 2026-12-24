import request from '@/utils/http'
import type { InventoryForm, InventoryIp, InventoryItem } from '@/types/inventory'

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

/** IP / 作品字典（鸣潮、明日方舟…；新 IP 保存商品时会自动建档） */
export function fetchInventoryIps() {
  return request.get<InventoryIp[]>({
    url: '/api/ips',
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

export function updateInventoryItem(id: number, data: InventoryForm) {
  return request.put<InventoryItem>({
    url: `/api/inventory/${id}`,
    data,
    showErrorMessage: false
  })
}

export function deleteInventoryItem(id: number) {
  return request.del<null>({
    url: `/api/inventory/${id}`,
    showErrorMessage: false
  })
}

/** 快捷入库：只传数量，后端累加到现有库存 */
export function stockInInventoryItem(id: number, quantity: number) {
  return request.post<InventoryItem>({
    url: `/api/inventory/${id}/stock-in`,
    data: { quantity },
    showErrorMessage: false
  })
}

export function resetInventoryDemo() {
  return request.post<InventoryItem[]>({
    url: '/api/inventory/reset-demo',
    showErrorMessage: false
  })
}
