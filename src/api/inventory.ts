import request from '@/utils/http'
import type { InventoryForm, InventoryIp, InventoryItem, InventorySeries } from '@/types/inventory'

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

/** 系列 / 主题 / 联动字典（头像双闪、鎏金浮影、深空映像…） */
export function fetchInventorySeries() {
  return request.get<InventorySeries[]>({
    url: '/api/series',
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

export interface UploadImageResult {
  url: string
}

/** 上传商品图片：从本地选择文件，返回后端托管的 /api/uploads/merch/... 地址 */
export function uploadInventoryImage(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<UploadImageResult>({
    url: '/api/uploads/image',
    data: formData,
    showErrorMessage: false
  })
}
