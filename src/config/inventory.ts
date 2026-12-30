import type { InventoryItem, InventoryStatus, MerchCategory, StockLevel } from '@/types/inventory'

/** 商品表格列排序点击顺序：统一降序优先，不提供取消排序态 */
export const INVENTORY_SORT_ORDERS: Array<'descending' | 'ascending'> = ['descending', 'ascending']

/** 商品类表格统一默认排序：品类降序（按后台维护顺序） */
export const DEFAULT_INVENTORY_SORT = { prop: 'category', order: 'descending' as const }

export interface CategoryMeta {
  label: MerchCategory
  emoji: string
  color: string
  gradient: string
}

/** 周边品类视觉配置：列表、筛选、统计共用一套配色 */
export const INVENTORY_CATEGORIES: CategoryMeta[] = [
  {
    label: '吧唧',
    emoji: '🪙',
    color: '#FF7FAE',
    gradient: 'linear-gradient(135deg, #FFB0CE 0%, #FF77A9 100%)'
  },
  {
    label: '亚克力立牌',
    emoji: '🪧',
    color: '#7C6CF6',
    gradient: 'linear-gradient(135deg, #B6A9FF 0%, #7C6CF6 100%)'
  },
  {
    label: '亚克力摆件',
    emoji: '🧩',
    color: '#3FC8A5',
    gradient: 'linear-gradient(135deg, #99EBD4 0%, #32C29E 100%)'
  },
  {
    label: '工卡',
    emoji: '🪪',
    color: '#4EA6F4',
    gradient: 'linear-gradient(135deg, #9AD8FF 0%, #4EA6F4 100%)'
  },
  {
    label: '套组',
    emoji: '🎁',
    color: '#FFB648',
    gradient: 'linear-gradient(135deg, #FFDB96 0%, #FFB13F 100%)'
  }
]

export const CATEGORY_MAP = INVENTORY_CATEGORIES.reduce(
  (map, item) => {
    map[item.label] = item
    return map
  },
  {} as Record<MerchCategory, CategoryMeta>
)

export function getCategoryMeta(category: MerchCategory | string): CategoryMeta {
  return (
    CATEGORY_MAP[category as MerchCategory] || {
      label: category as MerchCategory,
      emoji: '🎁',
      color: '#7C6CF6',
      gradient: 'linear-gradient(135deg, #C9BFFF 0%, #8D7BF7 100%)'
    }
  )
}

export const INVENTORY_STATUS_OPTIONS: Array<{ label: string; value: InventoryStatus }> = [
  { label: '在售', value: 'on_sale' },
  { label: '已停售', value: 'off_shelf' }
]

export const STOCK_LEVEL_TEXT: Record<StockLevel, string> = {
  ok: '库存正常',
  out: '已售罄',
  off: '已停售'
}

/** 在售且库存为 0 为售罄；其余在售为正常；停售不参与预警 */
export function getStockLevel(item: Pick<InventoryItem, 'stock' | 'status'>): StockLevel {
  if (item.status === 'off_shelf') return 'off'
  if (item.stock <= 0) return 'out'
  return 'ok'
}

export function getStatusText(status: InventoryStatus): string {
  return status === 'on_sale' ? '在售' : '已停售'
}

export interface InventoryDisplayStatus {
  state: StockLevel | 'untracked'
  label: string
}

/** 周边管理卡片角标：停售优先，其次区分未入库、库存正常、已售罄 */
export function getInventoryDisplayStatus(
  item: Pick<InventoryItem, 'stock' | 'status' | 'inInventory'>
): InventoryDisplayStatus {
  if (item.status === 'off_shelf') return { state: 'off', label: STOCK_LEVEL_TEXT.off }
  if (!item.inInventory) return { state: 'untracked', label: '未入库' }
  if (item.stock <= 0) return { state: 'out', label: STOCK_LEVEL_TEXT.out }
  return { state: 'ok', label: STOCK_LEVEL_TEXT.ok }
}
