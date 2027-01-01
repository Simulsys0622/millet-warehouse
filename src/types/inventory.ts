/** 二次元周边品类名称（来自 categories 表，可动态新增） */
export type MerchCategory = string

/** 销售状态：在售 / 已停售 */
export type InventoryStatus = 'on_sale' | 'off_shelf'

/** 库存状态：正常 / 售罄 / 已停售 */
export type StockLevel = 'ok' | 'out' | 'off'

/** 库存列表可排序字段 */
export type InventorySortField = 'category' | 'series' | 'theme' | 'price' | 'stock' | 'status'

/** 排序方向 */
export type InventorySortOrder = 'asc' | 'desc'

/** 库存台账中的一条周边商品 */
export interface InventoryItem {
  /** 数据库自增主键（INTEGER PRIMARY KEY AUTOINCREMENT） */
  id: number
  /** 所属 IP 在 ips 表中的 id */
  ipId: number
  /** 商品唯一编码，如 WW-BJ-001 */
  sku: string
  name: string
  /** 商品图片链接，列表封面使用；空字符串表示用品类默认图标 */
  imageUrl: string
  /** 所属 IP / 作品 */
  ip: string
  /** 角色 */
  role: string
  category: MerchCategory
  /** 所属系列在 series 表中的 id；未归系列为 null */
  seriesId: number | null
  /** 所属系列名称（由后端 JOIN 返回） */
  series: string | null
  /** 所属主题 id；未归主题为 null */
  themeId: number | null
  /** 所属主题名称（由后端 JOIN 返回） */
  theme: string | null
  /** 款式（选填，用于区分同系列同角色不同版本） */
  style: string
  /** 自定义商品名称（选填）；为空时使用「款型 · 品类 · 角色（款式）」自动生成 */
  customName: string
  /** 参考售价（元） */
  price: number
  /** 当前库存件数 */
  stock: number
  /** 1 表示已加入当前账号库存列表，0 表示未入库 */
  inInventory: number
  status: InventoryStatus
  note: string
  createdAt: string
  updatedAt: string
}

/** 新增 / 编辑表单提交的数据 */
export type InventoryForm = Omit<
  InventoryItem,
  'id' | 'ipId' | 'sku' | 'name' | 'series' | 'theme' | 'inInventory' | 'createdAt' | 'updatedAt'
>

/** IP / 作品字典项（来自后端 ips 表） */
export interface InventoryIp {
  id: number
  name: string
}

/** 品类字典项（来自后端 categories 表） */
export interface InventoryCategory {
  id: number
  parentId: number | null
  name: string
  code: string
  sortOrder: number
  isActive: number
  /** 引用该品类的周边档案数量（reference-data 聚合返回） */
  itemCount?: number
}

/** 系列字典项（来自后端 series 表） */
export interface InventorySeries {
  id: number
  ipId: number
  name: string
  code: string
  partnerName: string | null
  releaseDate: string | null
  sortOrder: number
  isActive: number
  /** 引用该系列的周边档案数量（reference-data 聚合返回） */
  itemCount?: number
  createdAt: string
}

/** 主题字典项（来自后端 themes 表） */
export interface InventoryTheme {
  id: number
  ipId: number
  name: string
  code: string
  sortOrder: number
  isActive: number
  /** 引用该主题的周边档案数量（reference-data 聚合返回） */
  itemCount?: number
  createdAt: string
}

/** 角色字典项（来自后端 characters 表） */
export interface InventoryCharacter {
  id: number
  ipId: number
  name: string
  version: string
  sortOrder: number
}

/** 页面打开时一次拉取的公共字典 */
export interface InventoryReferenceData {
  ips: InventoryIp[]
  series: InventorySeries[]
  themes: InventoryTheme[]
  categories: InventoryCategory[]
  characters: InventoryCharacter[]
}

export interface InventorySummary {
  totalSku: number
  onSaleCount: number
  offShelfCount: number
  totalStock: number
  totalValue: number
  outCount: number
}

export interface InventoryPageQuery {
  current: number
  size: number
  keyword?: string
  ip?: string
  role?: string
  category?: string
  series?: string
  theme?: string
  level?: StockLevel
  sortBy?: InventorySortField
  sortOrder?: InventorySortOrder
}

export interface InventoryPageResult {
  items: InventoryItem[]
  total: number
  current: number
  size: number
  summary: InventorySummary
}

/** 货值统计分组项（按系列 / 按角色） */
export interface ValueStatItem {
  name: string
  value: number
  quantity: number
  skuCount: number
}

export interface ValueStats {
  totalValue: number
  byIp: ValueStatItem[]
  byCategory: ValueStatItem[]
  bySeries: ValueStatItem[]
  byTheme: ValueStatItem[]
  byRole: ValueStatItem[]
}

export interface CategoryForm {
  name: string
  parentId: number | null
  sortOrder: number
}

export interface ThemeForm {
  ipId: number | null
  name: string
  sortOrder: number
}

export interface SeriesForm {
  ipId: number | null
  name: string
  partnerName: string | null
  releaseDate: string | null
  sortOrder: number
}

export interface CharacterForm {
  ipId: number | null
  name: string
  version: string
  sortOrder: number
}
