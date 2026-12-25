import { defineStore } from 'pinia'
import type {
  InventoryCategory,
  InventoryCharacter,
  InventoryForm,
  InventoryIp,
  InventoryItem,
  InventorySeries
} from '@/types/inventory'
import { getStockLevel } from '@/config/inventory'
import {
  createInventoryItem,
  deleteInventoryArchive,
  fetchInventoryCategories,
  fetchInventoryCharacters,
  fetchInventoryIps,
  fetchInventoryList,
  fetchInventorySeries,
  removeInventoryStock,
  stockInInventoryItem,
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
    /** 系列字典：筛选和新增/编辑商品下拉共用 */
    series: [] as InventorySeries[],
    /** 品类字典：库存表单 / 筛选与资料管理共用 */
    categories: [] as InventoryCategory[],
    /** 角色字典：新增 / 编辑周边的角色选择器使用 */
    characters: [] as InventoryCharacter[],
    loading: false,
    loaded: false
  }),

  getters: {
    summary(state) {
      const inStock = state.items.filter((item) => item.stock > 0)
      const onSaleInStock = inStock.filter((item) => item.status === 'on_sale')
      const outCount = state.items.filter((item) => getStockLevel(item) === 'out').length
      return {
        totalSku: inStock.length,
        onSaleCount: onSaleInStock.length,
        offShelfCount: inStock.length - onSaleInStock.length,
        totalStock: state.items.reduce((sum, item) => sum + item.stock, 0),
        totalValue: state.items.reduce((sum, item) => sum + item.price * item.stock, 0),
        outCount
      }
    }
  },

  actions: {
    /** 从后端拉取库存列表；筛选变化 / 新增后调用 */
    async fetchItems() {
      this.loading = true
      try {
        this.items = await fetchInventoryList()
        this.loaded = true
      } finally {
        this.loading = false
      }
    },

    /** 加载 品类 / IP / 系列 字典；页面初始化或资料管理改动后调用 */
    async fetchDictionaries() {
      const [ipList, seriesList, categoryList] = await Promise.all([
        fetchInventoryIps(),
        fetchInventorySeries(),
        fetchInventoryCategories()
      ])
      this.ips = ipList
      this.series = seriesList
      this.categories = categoryList
    },

    /** 角色字典单独加载；角色管理改动后也用它刷新 */
    async fetchCharacters() {
      this.characters = await fetchInventoryCharacters()
    },

    async addItem(payload: InventoryForm): Promise<InventoryItem> {
      const saved = await createInventoryItem(payload)
      // 添加完成后重新拉取列表，顺序和内容以后端返回为准
      await this.fetchItems()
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

    /** 从当前账号库存移除；周边档案仍保留，只是当前账号库存归 0 */
    async removeItem(id: number): Promise<void> {
      await removeInventoryStock(id)
      const index = this.items.findIndex((item) => item.id === id)
      if (index !== -1) this.items.splice(index, 1, { ...this.items[index], stock: 0 })
    },

    /** 删除全账号共享的周边档案 */
    async removeArchive(id: number): Promise<void> {
      await deleteInventoryArchive(id)
      const index = this.items.findIndex((item) => item.id === id)
      if (index !== -1) this.items.splice(index, 1)
    },

    /** 快捷入库：把商品库存直接增加 quantity，后端返回更新后的商品 */
    async addStock(id: number, quantity: number): Promise<InventoryItem> {
      const saved = await stockInInventoryItem(id, quantity)
      const index = this.items.findIndex((item) => item.id === id)
      if (index !== -1) this.items.splice(index, 1, saved)
      return saved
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
