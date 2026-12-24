/** 二次元周边品类 */
export type MerchCategory = '吧唧' | '亚克力立牌' | '亚克力摆件' | '工卡' | '套组'

/** 可作为筛选条件的一级品类（父类） */
export type CategoryParent = '亚克力'

/** 销售状态：在售 / 已停售 */
export type InventoryStatus = 'on_sale' | 'off_shelf'

/** 库存状态：正常 / 售罄 / 已停售 */
export type StockLevel = 'ok' | 'out' | 'off'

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
  /** 参考售价（元） */
  price: number
  /** 当前库存件数 */
  stock: number
  /** 库位编码，如 A-01 */
  location: string
  status: InventoryStatus
  note: string
  createdAt: string
  updatedAt: string
}

/** 新增 / 编辑表单提交的数据 */
export type InventoryForm = Omit<
  InventoryItem,
  'id' | 'ipId' | 'sku' | 'location' | 'name' | 'series' | 'createdAt' | 'updatedAt'
>

/** IP / 作品字典项（来自后端 ips 表） */
export interface InventoryIp {
  id: number
  name: string
}

/** 系列字典项（来自后端 series 表） */
export interface InventorySeries {
  id: number
  ipId: number
  name: string
}
