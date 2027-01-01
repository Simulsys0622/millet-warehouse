import request from '@/utils/http'
import type { ValueStats } from '@/types/inventory'

/** 我的库存可排序字段 */
export type CollectionSortField = 'category' | 'series' | 'theme' | 'quantity'

/** 排序方向 */
export type CollectionSortOrder = 'asc' | 'desc'

export interface CollectionQuery {
  current: number
  size: number
  keyword?: string
  ip?: string
  role?: string
  category?: string
  series?: string
  theme?: string
  sortBy?: CollectionSortField
  sortOrder?: CollectionSortOrder
}

export interface CollectionItem {
  id: number
  inventoryItemId: number
  name: string
  sku: string
  imageUrl: string
  price: number
  status: string
  ip: string
  category: string
  series: string | null
  theme: string | null
  role: string
  quantity: number
  note: string
  updatedAt: string
}

export interface CollectionSummary {
  totalSku: number
  totalQuantity: number
  totalValue: number
}

export interface CollectionPageResult {
  items: CollectionItem[]
  total: number
  current: number
  size: number
  summary: CollectionSummary
}

export function fetchCollectionPage(params: CollectionQuery) {
  return request.get<CollectionPageResult>({
    url: '/api/collection',
    params,
    showErrorMessage: false
  })
}

export function addCollectionItem(data: {
  inventoryItemId: number
  quantity: number
  note?: string
}) {
  return request.post<CollectionItem>({
    url: '/api/collection',
    data,
    showErrorMessage: false
  })
}

/** 批量添加收藏：多选商品统一数量与备注 */
export function addCollectionItems(data: { ids: number[]; quantity: number; note?: string }) {
  return request.post<CollectionItem[]>({
    url: '/api/collection/batch',
    data,
    showErrorMessage: false
  })
}

/** 批量修改收藏备注 */
export function updateCollectionItemsNote(data: { ids: number[]; note: string }) {
  return request.put<CollectionItem[]>({
    url: '/api/collection/batch-note',
    data,
    showErrorMessage: false
  })
}

/** 批量移除收藏 */
export function removeCollectionItems(ids: number[]) {
  return request.post<null>({
    url: '/api/collection/batch-remove',
    data: { ids },
    showErrorMessage: false
  })
}

/** 当前账号个人库存数量映射 */
export function fetchCollectionQuantities() {
  return request.get<Array<{ inventoryItemId: number; quantity: number }>>({
    url: '/api/collection/quantities',
    showErrorMessage: false
  })
}

/** 个人库存货值统计（跟随当前筛选） */
export function fetchCollectionValueStats(params: CollectionQuery) {
  return request.get<ValueStats>({
    url: '/api/collection/value-stats',
    params,
    showErrorMessage: false
  })
}

export function updateCollectionItem(id: number, data: { quantity: number; note?: string }) {
  return request.put<CollectionItem>({
    url: `/api/collection/${id}`,
    data,
    showErrorMessage: false
  })
}

export function removeCollectionItem(id: number) {
  return request.del<null>({
    url: `/api/collection/${id}`,
    showErrorMessage: false
  })
}
