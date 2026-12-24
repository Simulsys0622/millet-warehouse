import { defineStore } from 'pinia'
import type { InventoryForm, InventoryIp, InventoryItem } from '@/types/inventory'
import { getStockLevel } from '@/config/inventory'
import {
  createInventoryItem,
  deleteInventoryItem,
  fetchInventoryIps,
  fetchInventoryList,
  resetInventoryDemo,
  updateInventoryItem
} from '@/api/inventory'

/**
 * 库存 store
 * 数据来源：millet-warehouse-server（Fastify + SQLite）
 * 不再使用 localStorage 持久化，库存列表在页面加载时从后端拉取。
 */
export const useInventoryStore = defineStore('milletInventory', {
  state: () => ({
    items: [] as InventoryItem[],
    /** IP 字典：筛选和新增商品下拉共用；新增 IP 时后端自动建档并回写 */
    ips: [] as InventoryIp[],
    loading: false,
    loaded: false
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
    /** 从后端拉取全部库存；页面加载 / 刷新时调用 */
    async fetchItems() {
      this.loading = true
      try {
        const [items, ipList] = await Promise.all([fetchInventoryList(), fetchInventoryIps()])
        this.items = items
        this.ips = ipList
        this.loaded = true
      } finally {
        this.loading = false
      }
    },

    async addItem(payload: InventoryForm): Promise<InventoryItem> {
      const saved = await createInventoryItem(payload)
      this.items.unshift(saved)
      this.syncIpOption(saved)
      return saved
    },

    async updateItem(id: number, payload: InventoryForm): Promise<InventoryItem> {
      const saved = await updateInventoryItem(id, payload)
      const index = this.items.findIndex((item) => item.id === id)
      if (index !== -1) this.items.splice(index, 1, saved)
      this.syncIpOption(saved)
      return saved
    },

    async removeItem(id: number): Promise<void> {
      await deleteInventoryItem(id)
      const index = this.items.findIndex((item) => item.id === id)
      if (index !== -1) this.items.splice(index, 1)
    },

    /** 让后端恢复为初始的 23 条示例库存，并把最新列表写回本地 store */
    async resetDemoData(): Promise<void> {
      const [items, ipList] = await Promise.all([resetInventoryDemo(), fetchInventoryIps()])
      this.items = items
      this.ips = ipList
      this.loaded = true
    },

    /** 用户在「所属 IP」里输入了新 IP 时，把它补进下拉字典，避免筛选 / 编辑时看不到 */
    syncIpOption(item: InventoryItem) {
      if (!this.ips.some((ip) => ip.name === item.ip)) {
        this.ips.push({ id: item.ipId, name: item.ip })
        this.ips.sort((a, b) => a.id - b.id)
      }
    }
  }
})
