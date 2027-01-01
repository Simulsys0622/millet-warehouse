import request from '@/utils/http'
import type {
  CategoryForm,
  CharacterForm,
  InventoryCategory,
  InventoryCharacter,
  InventoryForm,
  InventoryIp,
  InventoryItem,
  InventoryPageQuery,
  InventoryPageResult,
  InventoryReferenceData,
  InventorySeries,
  InventoryStatus,
  InventoryTheme,
  SeriesForm,
  ThemeForm,
  ValueStats
} from '@/types/inventory'

/**
 * 库存管理接口
 * 数据由 millet-warehouse-server（Fastify + SQLite）提供。
 * 错误交由页面 / store 统一用 ElMessage 展示，所以这里关闭 axios 封装的自动错误提示。
 */

export function fetchInventoryPage(params: InventoryPageQuery) {
  return request.get<InventoryPageResult>({
    url: '/api/inventory',
    params,
    showErrorMessage: false
  })
}

/** 库存货值按系列 / 角色统计 */
export function fetchInventoryValueStats() {
  return request.get<ValueStats>({
    url: '/api/inventory/value-stats',
    showErrorMessage: false
  })
}

/** 全量周边档案：库存管理快速入库 / 售罄统计使用；stock 为当前账号库存 */
export function fetchMerchList() {
  return request.get<InventoryItem[]>({
    url: '/api/merch/all',
    showErrorMessage: false
  })
}

export interface MerchPageQuery {
  current: number
  size: number
  keyword?: string
  ip?: string
  role?: string
  category?: string
  series?: string
  theme?: string
  status?: InventoryStatus
}

export interface MerchPageResult {
  items: InventoryItem[]
  total: number
  current: number
  size: number
}

/** 周边管理分页列表：筛选和分页都由后端处理 */
export function fetchMerchPage(params: MerchPageQuery) {
  return request.get<MerchPageResult>({
    url: '/api/merch',
    params,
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

/** 系列 / 款型字典（编队立绘、头像双闪…） */
export function fetchInventorySeries() {
  return request.get<InventorySeries[]>({
    url: '/api/series',
    showErrorMessage: false
  })
}

/** 主题字典（琉光彩影、深空映像、玄方万象…） */
export function fetchInventoryThemes() {
  return request.get<InventoryTheme[]>({
    url: '/api/themes',
    showErrorMessage: false
  })
}

/** 品类字典（动态；品类管理新增后会同步变化） */
export function fetchInventoryCategories() {
  return request.get<InventoryCategory[]>({
    url: '/api/categories',
    showErrorMessage: false
  })
}

/** 角色字典 */
export function fetchInventoryCharacters() {
  return request.get<InventoryCharacter[]>({
    url: '/api/characters',
    showErrorMessage: false
  })
}

/** 一次取回 IP / 款型 / 主题 / 品类 / 角色字典 */
export function fetchInventoryReferenceData() {
  return request.get<InventoryReferenceData>({
    url: '/api/reference-data',
    showErrorMessage: false
  })
}

export function createInventoryCategory(data: CategoryForm) {
  return request.post<InventoryCategory>({
    url: '/api/categories',
    data,
    showErrorMessage: false
  })
}

export function updateInventoryCategory(id: number, data: CategoryForm) {
  return request.put<InventoryCategory>({
    url: `/api/categories/${id}`,
    data,
    showErrorMessage: false
  })
}

/** 按传入的品类 id 顺序整体重排品类字典 */
export function reorderInventoryCategories(ids: number[]) {
  return request.put<InventoryCategory[]>({
    url: '/api/categories/reorder',
    data: { ids },
    showErrorMessage: false
  })
}

/** 保存两级品类树顺序与归属：节点顺序即展示顺序，parentId 表示所属一级分组 */
export function reorderInventoryCategoryTree(
  nodes: Array<{ id: number; parentId: number | null }>
) {
  return request.put<InventoryCategory[]>({
    url: '/api/categories/reorder',
    data: { nodes },
    showErrorMessage: false
  })
}

export function deleteInventoryCategory(id: number) {
  return request.del<null>({
    url: `/api/categories/${id}`,
    showErrorMessage: false
  })
}

export function createInventorySeries(data: SeriesForm) {
  return request.post<InventorySeries>({
    url: '/api/series',
    data,
    showErrorMessage: false
  })
}

export function updateInventorySeries(id: number, data: SeriesForm) {
  return request.put<InventorySeries>({
    url: `/api/series/${id}`,
    data,
    showErrorMessage: false
  })
}

/** 按传入的款型 id 顺序整体重排款型字典 */
export function reorderInventorySeries(ids: number[]) {
  return request.put<InventorySeries[]>({
    url: '/api/series/reorder',
    data: { ids },
    showErrorMessage: false
  })
}

export function deleteInventorySeries(id: number) {
  return request.del<null>({
    url: `/api/series/${id}`,
    showErrorMessage: false
  })
}

export function createInventoryTheme(data: ThemeForm) {
  return request.post<InventoryTheme>({
    url: '/api/themes',
    data,
    showErrorMessage: false
  })
}

export function updateInventoryTheme(id: number, data: ThemeForm) {
  return request.put<InventoryTheme>({
    url: `/api/themes/${id}`,
    data,
    showErrorMessage: false
  })
}

export function reorderInventoryThemes(ids: number[]) {
  return request.put<InventoryTheme[]>({
    url: '/api/themes/reorder',
    data: { ids },
    showErrorMessage: false
  })
}

export function deleteInventoryTheme(id: number) {
  return request.del<null>({
    url: `/api/themes/${id}`,
    showErrorMessage: false
  })
}

export function createInventoryCharacter(data: CharacterForm) {
  return request.post<InventoryCharacter>({
    url: '/api/characters',
    data,
    showErrorMessage: false
  })
}

export function updateInventoryCharacter(id: number, data: CharacterForm) {
  return request.put<InventoryCharacter>({
    url: `/api/characters/${id}`,
    data,
    showErrorMessage: false
  })
}

export function deleteInventoryCharacter(id: number) {
  return request.del<null>({
    url: `/api/characters/${id}`,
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

/** 只移除当前账号的库存记录，不删除周边档案 */
export function removeInventoryStock(id: number) {
  return request.del<null>({
    url: `/api/inventory/${id}`,
    showErrorMessage: false
  })
}

export interface BatchUpdateMerchPayload {
  ids: number[]
  category?: string
  seriesId?: number | null
  themeId?: number | null
}

/** 批量修改周边档案的品类 / 款型 / 主题；款型 / 主题传 null 表示清空 */
export function batchUpdateMerch(data: BatchUpdateMerchPayload) {
  return request.post<InventoryItem[]>({
    url: '/api/merch/batch-update',
    data,
    showErrorMessage: false
  })
}

/** 删除全账号共享的周边档案 */
export function deleteInventoryArchive(id: number) {
  return request.del<null>({
    url: `/api/merch/${id}`,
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

/** 批量一键入库：多选商品统一累加相同数量 */
export function stockInInventoryItems(ids: number[], quantity: number) {
  return request.post<InventoryItem[]>({
    url: '/api/inventory/batch-stock-in',
    data: { ids, quantity },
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
