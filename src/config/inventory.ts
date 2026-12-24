import type {
  CategoryParent,
  InventoryItem,
  InventoryStatus,
  MerchCategory,
  StockLevel
} from '@/types/inventory'

export interface CategoryMeta {
  label: MerchCategory
  emoji: string
  color: string
  gradient: string
}

/** 周边品类视觉配置：列表、筛选、统计共用一套配色 */
export const INVENTORY_CATEGORIES: CategoryMeta[] = [
  {
    label: '头像吧唧',
    emoji: '🪙',
    color: '#FF7FAE',
    gradient: 'linear-gradient(135deg, #FFB0CE 0%, #FF77A9 100%)'
  },
  {
    label: '特殊吧唧',
    emoji: '✨',
    color: '#E85D9A',
    gradient: 'linear-gradient(135deg, #FFC1DA 0%, #EF6AA8 100%)'
  },
  {
    label: '工卡',
    emoji: '🪪',
    color: '#4EA6F4',
    gradient: 'linear-gradient(135deg, #9AD8FF 0%, #4EA6F4 100%)'
  },
  {
    label: '亚克力立牌',
    emoji: '🪧',
    color: '#7C6CF6',
    gradient: 'linear-gradient(135deg, #B6A9FF 0%, #7C6CF6 100%)'
  },
  {
    label: '套组',
    emoji: '🎁',
    color: '#FFB648',
    gradient: 'linear-gradient(135deg, #FFDB96 0%, #FFB13F 100%)'
  },
  {
    label: '亚克力摆件',
    emoji: '🧩',
    color: '#3FC8A5',
    gradient: 'linear-gradient(135deg, #99EBD4 0%, #32C29E 100%)'
  }
]

export const CATEGORY_MAP = INVENTORY_CATEGORIES.reduce(
  (map, item) => {
    map[item.label] = item
    return map
  },
  {} as Record<MerchCategory, CategoryMeta>
)

/** 品类树分组：父类用于筛选，子类才是商品可选择的末级品类 */
export const INVENTORY_CATEGORY_GROUPS: Array<{
  label: string
  parent: CategoryParent | null
  children: MerchCategory[]
}> = [
  { label: '吧唧', parent: '吧唧', children: ['头像吧唧', '特殊吧唧'] },
  { label: '亚克力', parent: '亚克力', children: ['亚克力立牌', '亚克力摆件'] },
  { label: '工卡', parent: null, children: ['工卡'] },
  { label: '套组', parent: null, children: ['套组'] }
]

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

export interface LocationMeta {
  code: string
  name: string
}

/**
 * 第一版先内置库位，后续做「库位管理」时替换为独立的库位数据。
 */
export const INVENTORY_LOCATIONS: LocationMeta[] = [
  { code: 'A-01', name: '吧唧区' },
  { code: 'B-02', name: '立牌区' },
  { code: 'C-03', name: '摆件区' },
  { code: 'D-01', name: '工卡区' },
  { code: 'E-01', name: '套组区' },
  { code: 'F-01', name: '备用区 F' },
  { code: 'G-01', name: '备用区 G' },
  { code: 'H-01', name: '备用区 H' }
]

export function getLocationName(code: string): string {
  return INVENTORY_LOCATIONS.find((loc) => loc.code === code)?.name || '未设置库位'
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
