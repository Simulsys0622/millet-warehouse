import type {
  InventoryCategory,
  InventoryCharacter,
  InventoryItem,
  InventoryStatus,
  MerchCategory,
  StockLevel
} from '@/types/inventory'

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
    label: '徽章',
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

/** 角色按实装版本倒序排列（新版本在最上面），与表格角色排序规则一致 */
export function sortCharactersByVersionDesc(
  characters: InventoryCharacter[]
): InventoryCharacter[] {
  return [...characters].sort((a, b) => b.sortOrder - a.sortOrder || b.id - a.id)
}

/** 角色筛选 / 选择器的选项：按实装版本倒序，可按 IP 过滤并去重 */
export function getRoleNamesByVersionDesc(
  characters: InventoryCharacter[],
  ipId?: number | null
): string[] {
  const list = ipId == null ? characters : characters.filter((item) => item.ipId === ipId)
  return [...new Set(sortCharactersByVersionDesc(list).map((item) => item.name))]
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

export interface CategoryCascaderOption {
  label: string
  value: string
  children?: CategoryCascaderOption[]
  [key: string]: unknown
}

/** 纯分组节点：带有子品类且自身没有直接挂商品（如 亚克力 / 纸品） */
export function isCategoryGroup(
  categories: InventoryCategory[],
  category: InventoryCategory
): boolean {
  const hasChildren = categories.some((item) => item.parentId === category.id)
  return hasChildren && (category.itemCount ?? 0) === 0
}

/** 商品可挂接的品类：排除纯分组节点，叶子品类及自身仍挂商品的品类可选 */
export function getSelectableCategories(categories: InventoryCategory[]): InventoryCategory[] {
  return categories.filter((category) => !isCategoryGroup(categories, category))
}

/** 品类级联选择器选项：最多三级（一级分组 → 二级品类 → 三级款型） */
export function buildCategoryCascaderOptions(
  categories: InventoryCategory[]
): CategoryCascaderOption[] {
  const idSet = new Set(categories.map((item) => item.id))
  const childrenByParent = new Map<number, InventoryCategory[]>()
  for (const category of categories) {
    if (category.parentId == null || !idSet.has(category.parentId)) continue
    const children = childrenByParent.get(category.parentId) ?? []
    children.push(category)
    childrenByParent.set(category.parentId, children)
  }
  const buildOption = (category: InventoryCategory): CategoryCascaderOption => {
    const children = childrenByParent.get(category.id) ?? []
    const option: CategoryCascaderOption = { label: category.name, value: category.name }
    if (children.length > 0) option.children = children.map(buildOption)
    return option
  }
  // 按接口返回的排序顺序输出
  return categories
    .filter((category) => category.parentId == null || !idSet.has(category.parentId))
    .map(buildOption)
}

/** 取某个品类自身及所有下级品类的名称（用于前端本地筛选） */
export function getCategoryDescendantNames(
  categories: InventoryCategory[],
  name: string
): string[] {
  const root = categories.find((category) => category.name === name)
  if (!root) return [name]
  const ids = new Set<number>([root.id])
  let changed = true
  while (changed) {
    changed = false
    for (const category of categories) {
      if (category.parentId != null && ids.has(category.parentId) && !ids.has(category.id)) {
        ids.add(category.id)
        changed = true
      }
    }
  }
  return categories.filter((category) => ids.has(category.id)).map((category) => category.name)
}
