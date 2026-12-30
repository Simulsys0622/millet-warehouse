/** 售出记录（含商品档案展示字段） */
export interface SaleRecord {
  id: number
  inventoryItemId: number
  quantity: number
  unitPrice: number
  unitCost: number
  totalAmount: number
  costAmount: number
  profit: number
  channel: string
  buyer: string
  note: string
  soldAt: string
  createdAt: string
  sku: string
  imageUrl: string
  itemPrice: number
  ip: string
  category: string
  series: string | null
  role: string
  itemName: string
  sellerName: string
  sellerUsername: string
}

/** 新增售出表单 */
export interface SaleForm {
  inventoryItemId: number
  quantity: number
  unitPrice: number
  channel: string
  buyer: string
  note: string
  soldAt: string
}

export interface SalesPageQuery {
  current: number
  size: number
  keyword?: string
  channel?: string
  startDate?: string
  endDate?: string
}

export interface SalesSummary {
  totalRecords: number
  totalQuantity: number
  totalAmount: number
  totalCost: number
  totalProfit: number
  avgAmount: number
}

export interface SalesPageResult {
  items: SaleRecord[]
  total: number
  current: number
  size: number
  summary: SalesSummary
}

export interface SalesTrendPoint {
  fullDate: string
  date: string
  amount: number
  quantity: number
}

export interface SalesStats {
  totalRevenue: number
  totalCost: number
  totalProfit: number
  totalQuantity: number
  totalRecords: number
  monthRevenue: number
  monthCost: number
  monthProfit: number
  monthQuantity: number
  monthRecords: number
  todayRevenue: number
  todayCost: number
  todayProfit: number
  todayQuantity: number
  todayRecords: number
  trend: SalesTrendPoint[]
  recent: SaleRecord[]
}
