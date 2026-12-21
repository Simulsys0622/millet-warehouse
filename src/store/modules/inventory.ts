import { defineStore } from 'pinia'
import type {
  InventoryForm,
  InventoryItem,
  InventoryStatus,
  MerchCategory
} from '@/types/inventory'
import { INVENTORY_CATEGORIES, INVENTORY_LOCATIONS, getStockLevel } from '@/config/inventory'
import { createInventoryId } from '@/utils/inventory'

type SeedTuple = [
  sku: string,
  name: string,
  ip: string,
  role: string,
  category: MerchCategory,
  spec: string,
  price: number,
  stock: number,
  safetyStock: number,
  location: string,
  status: InventoryStatus,
  note: string
]

/** 首次打开展示的示例库存（二次元周边） */
const SEED_ITEMS: SeedTuple[] = [
  [
    'CY-BJ-001',
    '星穹列车同行徽章套组',
    '崩坏：星穹铁道',
    '三月七 / 丹恒 / 姬子',
    '吧唧',
    '58mm 马口铁 · 3 枚装',
    39,
    86,
    20,
    'A-01',
    'on_sale',
    '三月七、丹恒、姬子三人套组'
  ],
  [
    'CY-BJ-002',
    '放课后甜点部吧唧',
    '蔚蓝档案',
    '杏山和纱',
    '吧唧',
    '58mm 马口铁 · 单个',
    18,
    12,
    20,
    'A-01',
    'on_sale',
    '补货重点，展会前需备足'
  ],
  [
    'CY-BJ-003',
    '初音未来 16 周年纪念吧唧',
    '初音未来',
    '初音未来',
    '吧唧',
    '58mm 闪底',
    32,
    0,
    15,
    'A-01',
    'on_sale',
    '限定款，等待下一批到货'
  ],
  [
    'CY-BJ-004',
    '星野爱 · 偶像吧唧',
    '我推的孩子',
    '星野爱',
    '吧唧',
    '58mm 镭射',
    28,
    33,
    12,
    'A-01',
    'on_sale',
    ''
  ],
  [
    'CY-LP-001',
    '芙宁娜 · 剧场立牌',
    '原神',
    '芙宁娜',
    '亚克力立牌',
    '16cm 双层亚克力',
    69,
    34,
    10,
    'B-02',
    'on_sale',
    '含底座，附赠角色卡'
  ],
  [
    'CY-LP-002',
    '结束乐队全员立牌',
    '孤独摇滚！',
    '后藤一里 / 伊地知虹夏 / 山田凉 / 喜多郁代',
    '亚克力立牌',
    '12cm 单层 · 4 色',
    58,
    8,
    10,
    'B-02',
    'on_sale',
    ''
  ],
  [
    'CY-LP-003',
    '五条悟 · 无下限立牌',
    '咒术回战',
    '五条悟',
    '亚克力立牌',
    '18cm 大号 · 含底座',
    88,
    26,
    8,
    'B-02',
    'on_sale',
    ''
  ],
  [
    'CY-GJ-001',
    '吉伊卡哇 · 讨伐棒挂件',
    '吉伊卡哇',
    '吉伊卡哇',
    '亚克力挂件',
    '6cm 亚克力 · 珠链',
    25,
    120,
    30,
    'C-03',
    'on_sale',
    '人气款，出货快'
  ],
  [
    'CY-GJ-002',
    '小八猫 · 微笑挂件',
    '吉伊卡哇',
    '小八猫',
    '亚克力挂件',
    '5cm 亚克力 · 龙虾扣',
    25,
    64,
    25,
    'C-03',
    'on_sale',
    ''
  ],
  [
    'CY-GJ-003',
    '初音未来 · 葱葱挂件',
    '初音未来',
    '初音未来',
    '亚克力挂件',
    '7cm 亚克力 · 双面',
    29,
    19,
    15,
    'C-03',
    'on_sale',
    ''
  ],
  [
    'CY-SZ-001',
    '日向翔阳 · 飞吧色纸',
    '排球少年!!',
    '日向翔阳',
    '色纸',
    '14×10cm 烫金',
    22,
    53,
    15,
    'D-01',
    'on_sale',
    ''
  ],
  [
    'CY-SZ-002',
    '夏油杰 · 咒灵操术色纸',
    '咒术回战',
    '夏油杰',
    '色纸',
    '14×10cm 哑光',
    22,
    14,
    12,
    'D-01',
    'on_sale',
    ''
  ],
  [
    'CY-SZ-003',
    '芙宁娜 · 庆典色纸',
    '原神',
    '芙宁娜',
    '色纸',
    '14×10cm 珠光',
    25,
    21,
    10,
    'D-01',
    'off_shelf',
    '旧版已停售，余量清仓中'
  ],
  [
    'CY-MR-001',
    '吉伊卡哇 · 草莓蛋糕毛绒',
    '吉伊卡哇',
    '吉伊卡哇',
    '毛绒玩偶',
    '20cm 短毛绒',
    99,
    18,
    8,
    'E-01',
    'on_sale',
    ''
  ],
  [
    'CY-MR-002',
    '初音未来 · Fufu 毛绒玩偶',
    '初音未来',
    '初音未来',
    '毛绒玩偶',
    '30cm 趴趴款',
    169,
    3,
    6,
    'E-01',
    'on_sale',
    '补货在途'
  ],
  [
    'CY-SB-001',
    '芙宁娜 · 手办 1/7',
    '原神',
    '芙宁娜',
    '手办模型',
    '1/7 PVC · 高约 26cm',
    899,
    5,
    3,
    'F-01',
    'on_sale',
    '原盒未拆封'
  ],
  [
    'CY-SB-002',
    '初音未来 · 交响乐手办',
    '初音未来',
    '初音未来',
    '手办模型',
    '1/8 PVC · 高约 22cm',
    759,
    2,
    3,
    'F-01',
    'on_sale',
    '限定版，库存紧张'
  ],
  [
    'CY-SB-003',
    '五条悟 · 战损景品',
    '咒术回战',
    '五条悟',
    '手办模型',
    '景品 · 高约 18cm',
    129,
    0,
    4,
    'F-01',
    'on_sale',
    '等待补货'
  ],
  [
    'CY-KP-001',
    '星穹列车 · 光锥收藏卡',
    '崩坏：星穹铁道',
    '三月七 / 丹恒 / 姬子',
    '收藏卡牌',
    '盲袋单包 · 5 张',
    15,
    210,
    40,
    'G-01',
    'on_sale',
    '热销盲袋，按盒拆卖'
  ],
  [
    'CY-KP-002',
    '排球少年!! 角色卡（整盒）',
    '排球少年!!',
    '日向翔阳 / 影山飞雄',
    '收藏卡牌',
    '整盒 12 包 · 每包 3 张',
    168,
    14,
    10,
    'G-01',
    'on_sale',
    ''
  ],
  [
    'CY-WJ-001',
    '孤独摇滚！ B5 手账本',
    '孤独摇滚！',
    '后藤一里',
    '文具周边',
    'B5 · 128 页 · 横线',
    36,
    47,
    12,
    'H-01',
    'on_sale',
    ''
  ],
  [
    'CY-WJ-002',
    '吉伊卡哇 · 便签套装',
    '吉伊卡哇',
    '吉伊卡哇',
    '文具周边',
    '4 款图案 · 共 200 张',
    19,
    72,
    20,
    'H-01',
    'on_sale',
    ''
  ],
  [
    'CY-WJ-003',
    '初音未来 · 亚克力书签',
    '初音未来',
    '初音未来',
    '文具周边',
    '15cm 透明亚克力',
    22,
    38,
    12,
    'H-01',
    'on_sale',
    ''
  ]
]

function createSeedItems(): InventoryItem[] {
  const now = Date.now()
  return SEED_ITEMS.map((row, index) => {
    const [sku, name, ip, role, category, spec, price, stock, safetyStock, location, status, note] =
      row
    return {
      id: `seed-${String(index + 1).padStart(2, '0')}`,
      sku,
      name,
      ip,
      role,
      category,
      spec,
      price,
      stock,
      safetyStock,
      location,
      status,
      note,
      createdAt: new Date(now - (SEED_ITEMS.length - index) * 3600 * 1000 * 6).toISOString(),
      updatedAt: new Date(now - index * 3600 * 1000).toISOString()
    }
  })
}

function validateForm(
  payload: InventoryForm,
  items: InventoryItem[],
  excludeId?: string
): InventoryForm {
  const sku = payload.sku.trim().toUpperCase()
  if (!sku) throw new Error('请输入 SKU 编码')
  if (!/^[A-Z0-9-]{3,24}$/.test(sku)) {
    throw new Error('SKU 仅支持 3–24 位字母、数字和短横线')
  }
  if (items.some((item) => item.id !== excludeId && item.sku.toUpperCase() === sku)) {
    throw new Error(`SKU「${sku}」已存在，请更换一个编码`)
  }

  const name = payload.name.trim()
  if (!name) throw new Error('请输入商品名称')
  const ip = payload.ip.trim()
  if (!ip) throw new Error('请选择或填写所属 IP')
  if (!INVENTORY_CATEGORIES.some((category) => category.label === payload.category)) {
    throw new Error('请选择商品品类')
  }
  const spec = payload.spec.trim()
  if (!spec) throw new Error('请填写规格')

  const price = Number(payload.price)
  const stock = Number(payload.stock)
  const safetyStock = Number(payload.safetyStock)
  if (!Number.isFinite(price) || price < 0) throw new Error('售价不能小于 0')
  if (!Number.isFinite(stock) || stock < 0) throw new Error('库存数量不能小于 0')
  if (!Number.isFinite(safetyStock) || safetyStock < 0) throw new Error('安全库存不能小于 0')

  const location = payload.location.trim()
  if (!location) throw new Error('请选择存放库位')
  if (!INVENTORY_LOCATIONS.some((loc) => loc.code === location)) {
    throw new Error('请选择有效的库位')
  }
  if (payload.status !== 'on_sale' && payload.status !== 'off_shelf') {
    throw new Error('请选择销售状态')
  }

  return {
    sku,
    name,
    ip,
    role: payload.role.trim(),
    category: payload.category,
    spec,
    price: Math.round(price * 100) / 100,
    stock: Math.floor(stock),
    safetyStock: Math.floor(safetyStock),
    location,
    status: payload.status,
    note: payload.note.trim()
  }
}

export const useInventoryStore = defineStore('milletInventory', {
  state: () => ({
    items: createSeedItems()
  }),

  getters: {
    summary(state) {
      const onSale = state.items.filter((item) => item.status === 'on_sale')
      const outCount = onSale.filter((item) => getStockLevel(item) === 'out').length
      const lowCount = onSale.filter((item) => getStockLevel(item) === 'low').length
      return {
        totalSku: state.items.length,
        onSaleCount: onSale.length,
        offShelfCount: state.items.length - onSale.length,
        totalStock: state.items.reduce((sum, item) => sum + item.stock, 0),
        totalValue: state.items.reduce((sum, item) => sum + item.price * item.stock, 0),
        alertCount: outCount + lowCount,
        outCount,
        lowCount
      }
    },

    /** 需要补货的商品：库存售罄或偏低，越紧急越靠前 */
    stockAlerts(state): InventoryItem[] {
      return state.items
        .filter((item) => {
          const level = getStockLevel(item)
          return level === 'low' || level === 'out'
        })
        .sort((a, b) => {
          const ratioA = a.stock / Math.max(a.safetyStock, 1)
          const ratioB = b.stock / Math.max(b.safetyStock, 1)
          return ratioA - ratioB
        })
    }
  },

  actions: {
    addItem(payload: InventoryForm): InventoryItem {
      const clean = validateForm(payload, this.items)
      const now = new Date().toISOString()
      const item: InventoryItem = {
        id: createInventoryId(),
        ...clean,
        createdAt: now,
        updatedAt: now
      }
      this.items.unshift(item)
      return item
    },

    updateItem(id: string, payload: InventoryForm): InventoryItem {
      const index = this.items.findIndex((item) => item.id === id)
      if (index === -1) throw new Error('商品不存在或已被删除')
      const clean = validateForm(payload, this.items, id)
      const original = this.items[index]
      const updated: InventoryItem = {
        ...original,
        ...clean,
        // 保留原始创建时间，仅更新修改时间
        createdAt: original.createdAt,
        updatedAt: new Date().toISOString()
      }
      this.items.splice(index, 1, updated)
      return updated
    },

    removeItem(id: string) {
      const index = this.items.findIndex((item) => item.id === id)
      if (index === -1) throw new Error('商品不存在或已被删除')
      this.items.splice(index, 1)
    },

    /** 恢复为初始示例库存（覆盖本机浏览器里的当前数据） */
    resetDemoData() {
      this.items = createSeedItems()
    }
  },

  persist: {
    key: 'milletInventory',
    storage: localStorage
  }
})
