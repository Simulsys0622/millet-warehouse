import request from '@/utils/http'

/** 我的库存可排序字段 */
export type CollectionSortField = 'category' | 'series' | 'quantity'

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
