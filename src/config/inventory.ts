import type { InventoryItem, InventoryStatus, MerchCategory, StockLevel } from '@/types/inventory'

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
    label: '亚克力挂件',
    emoji: '🎐',
    color: '#5BB8F5',
    gradient: 'linear-gradient(135deg, #9AD8FF 0%, #4EA6F4 100%)'
  },
  {
    label: '色纸',
    emoji: '🖼️',
    color: '#FFB648',
    gradient: 'linear-gradient(135deg, #FFDB96 0%, #FFB13F 100%)'
  },
  {
    label: '毛绒玩偶',
    emoji: '🧸',
    color: '#FF936B',
    gradient: 'linear-gradient(135deg, #FFC6A6 0%, #FF9066 100%)'
  },
  {
    label: '手办模型',
    emoji: '🪆',
    color: '#A78BFA',
    gradient: 'linear-gradient(135deg, #D3C4FF 0%, #9F82F7 100%)'
  },
  {
    label: '收藏卡牌',
    emoji: '🃏',
    color: '#3FC8A5',
    gradient: 'linear-gradient(135deg, #99EBD4 0%, #32C29E 100%)'
  },
  {
    label: '文具周边',
    emoji: '✏️',
    color: '#7DCB63',
    gradient: 'linear-gradient(135deg, #C4EDAE 0%, #77C65A 100%)'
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

export interface LocationMeta {
  code: string
  name: string
}

/**
 * 第一版先内置库位，后续做「库位管理」时替换为独立的库位数据。
 */
export const INVENTORY_LOCATIONS: LocationMeta[] = [
  { code: 'A-01', name: '吧唧专区' },
  { code: 'B-02', name: '立牌专区' },
  { code: 'C-03', name: '挂件专区' },
  { code: 'D-01', name: '色纸专区' },
  { code: 'E-01', name: '毛绒专区' },
  { code: 'F-01', name: '手办柜' },
  { code: 'G-01', name: '卡牌册' },
  { code: 'H-01', name: '文具区' }
]

export function getLocationName(code: string): string {
  return INVENTORY_LOCATIONS.find((loc) => loc.code === code)?.name || '未设置库位'
}

export const INVENTORY_STATUS_OPTIONS: Array<{ label: string; value: InventoryStatus }> = [
  { label: '在售', value: 'on_sale' },
  { label: '已停售', value: 'off_shelf' }
]

/** IP 作品输入建议（仍支持手动输入新的 IP） */
export const INVENTORY_IP_SUGGESTIONS = [
  '崩坏：星穹铁道',
  '原神',
  '蔚蓝档案',
  '初音未来',
  '孤独摇滚！',
  '咒术回战',
  '排球少年!!',
  '吉伊卡哇',
  '我推的孩子'
]

export const STOCK_LEVEL_TEXT: Record<StockLevel, string> = {
  ok: '库存正常',
  low: '库存偏低',
  out: '已售罄',
  off: '已停售'
}

/** 在售且库存 ≤ 安全库存为偏低；库存为 0 为售罄；停售不预警 */
export function getStockLevel(
  item: Pick<InventoryItem, 'stock' | 'safetyStock' | 'status'>
): StockLevel {
  if (item.status === 'off_shelf') return 'off'
  if (item.stock <= 0) return 'out'
  if (item.stock <= item.safetyStock) return 'low'
  return 'ok'
}

export function getStatusText(status: InventoryStatus): string {
  return status === 'on_sale' ? '在售' : '已停售'
}
