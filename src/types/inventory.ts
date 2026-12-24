/** 二次元周边品类 */
export type MerchCategory =
  | '吧唧'
  | '亚克力立牌'
  | '亚克力挂件'
  | '色纸'
  | '毛绒玩偶'
  | '手办模型'
  | '收藏卡牌'
  | '文具周边'

/** 销售状态：在售 / 已停售 */
export type InventoryStatus = 'on_sale' | 'off_shelf'

/** 库存状态：正常 / 偏低 / 售罄 / 已停售 */
export type StockLevel = 'ok' | 'low' | 'out' | 'off'

/** 库存台账中的一条周边商品 */
export interface InventoryItem {
  /** 数据库自增主键（INTEGER PRIMARY KEY AUTOINCREMENT） */
  id: number
  /** 所属 IP 在 ips 表中的 id */
  ipId: number
  /** 商品唯一编码，如 CY-BJ-001 */
  sku: string
  name: string
  /** 所属 IP / 作品 */
  ip: string
  /** 角色 */
  role: string
  category: MerchCategory
  /** 规格描述，如 58mm 马口铁 · 3 枚装 */
  spec: string
  /** 参考售价（元） */
  price: number
  /** 当前库存件数 */
  stock: number
  /** 安全库存：在售且库存小于等于该值时触发预警 */
  safetyStock: number
  /** 库位编码，如 A-01 */
  location: string
  status: InventoryStatus
  note: string
  createdAt: string
  updatedAt: string
}

/** 新增 / 编辑表单提交的数据 */
export type InventoryForm = Omit<InventoryItem, 'id' | 'ipId' | 'createdAt' | 'updatedAt'>

/** IP / 作品字典项（来自后端 ips 表） */
export interface InventoryIp {
  id: number
  name: string
}
