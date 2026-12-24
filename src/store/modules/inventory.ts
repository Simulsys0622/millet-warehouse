import { defineStore } from 'pinia'
import type { InventoryForm, InventoryItem } from '@/types/inventory'
import { getStockLevel } from '@/config/inventory'
import {
  createInventoryItem,
  deleteInventoryItem,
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
        this.items = await fetchInventoryList()
        this.loaded = true
      } finally {
        this.loading = false
      }
    },

    async addItem(payload: InventoryForm): Promise<InventoryItem> {
      const saved = await createInventoryItem(payload)
      this.items.unshift(saved)
      return saved
    },

    async updateItem(id: number, payload: InventoryForm): Promise<InventoryItem> {
      const saved = await updateInventoryItem(id, payload)
      const index = this.items.findIndex((item) => item.id === id)
      if (index !== -1) this.items.splice(index, 1, saved)
      return saved
    },

    async removeItem(id: number): Promise<void> {
      await deleteInventoryItem(id)
      const index = this.items.findIndex((item) => item.id === id)
      if (index !== -1) this.items.splice(index, 1)
    },

    /** 让后端恢复为初始的 23 条示例库存，并把最新列表写回本地 store */
    async resetDemoData(): Promise<void> {
      this.items = await resetInventoryDemo()
      this.loaded = true
    }
  }
})
