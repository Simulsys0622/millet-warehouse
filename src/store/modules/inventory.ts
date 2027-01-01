import { defineStore } from 'pinia'
import type {
  InventoryCategory,
  InventoryCharacter,
  InventoryForm,
  InventoryIp,
  InventoryItem,
  InventoryPageQuery,
  InventorySummary,
  InventorySeries,
  InventoryTheme
} from '@/types/inventory'
import {
  createInventoryItem,
  deleteInventoryArchive,
  fetchInventoryCharacters,
  fetchInventoryPage,
  fetchInventoryReferenceData,
  fetchMerchList,
  removeInventoryStock,
  stockInInventoryItem,
  stockInInventoryItems,
  updateInventoryItem
} from '@/api/inventory'

/**
 * 库存 store
 * 数据来源：millet-warehouse-server（Fastify + SQLite）
 * 不再使用 localStorage 持久化，库存列表在页面加载时从后端拉取。
 */
export const useInventoryStore = defineStore('milletInventory', {
  state: () => ({
    /** 当前账号的库存列表：只包含有库存的周边 */
    items: [] as InventoryItem[],
    inventoryTotal: 0,
    inventorySummary: {
      totalSku: 0,
      onSaleCount: 0,
      offShelfCount: 0,
      totalStock: 0,
      totalValue: 0,
      outCount: 0
    } as InventorySummary,
    /** 全账号共享的周边档案列表 */
    merchItems: [] as InventoryItem[],
    /** IP 字典：筛选和新增商品下拉共用；新增 IP 时后端自动建档并回写 */
    ips: [] as InventoryIp[],
    /** 系列 / 款型字典：筛选和新增/编辑商品下拉共用 */
    series: [] as InventorySeries[],
    /** 主题字典：筛选、新增/编辑商品和资料管理共用 */
    themes: [] as InventoryTheme[],
    /** 品类字典：库存表单 / 筛选与资料管理共用 */
    categories: [] as InventoryCategory[],
    /** 角色字典：新增 / 编辑周边的角色选择器使用 */
    characters: [] as InventoryCharacter[],
    loading: false,
    merchLoading: false,
    loaded: false
  }),

  actions: {
    /** 从后端拉取库存分页列表和服务端汇总；筛选 / 分页变化后调用 */
    async fetchItems(query: InventoryPageQuery) {
      this.loading = true
      try {
        const result = await fetchInventoryPage(query)
        this.items = result.items
        this.inventoryTotal = result.total
        this.inventorySummary = result.summary
        this.loaded = true
      } finally {
        this.loading = false
      }
    },

    /** 拉取全账号共享的周边档案 */
    async fetchMerchItems() {
      this.merchLoading = true
      try {
        this.merchItems = await fetchMerchList()
      } finally {
        this.merchLoading = false
      }
    },

    /** 一次加载 IP / 系列 / 品类 / 角色四本公共字典；每次页面打开或资料管理改动后调用 */
    async fetchDictionaries() {
      const reference = await fetchInventoryReferenceData()
      this.ips = reference.ips
      this.series = reference.series
      this.themes = reference.themes ?? []
      this.categories = reference.categories
      this.characters = reference.characters
    },

    /** 角色字典单独加载；角色管理改动后也用它刷新 */
    async fetchCharacters() {
      this.characters = await fetchInventoryCharacters()
    },

    async addItem(payload: InventoryForm): Promise<InventoryItem> {
      const saved = await createInventoryItem(payload)
      this.syncIpOption(saved)
      return saved
    },

    async updateItem(id: number, payload: InventoryForm): Promise<InventoryItem> {
      const saved = await updateInventoryItem(id, payload)
      this.syncIpOption(saved)
      return saved
    },

    /** 从当前账号库存移除；周边档案仍保留，只是当前账号库存归 0 */
    async removeItem(id: number): Promise<void> {
      await removeInventoryStock(id)
    },

    /** 删除全账号共享的周边档案 */
    async removeArchive(id: number): Promise<void> {
      await deleteInventoryArchive(id)
    },

    /** 快捷入库：把商品库存直接增加 quantity，后端返回更新后的商品 */
    async addStock(id: number, quantity: number): Promise<InventoryItem> {
      return stockInInventoryItem(id, quantity)
    },

    /** 批量一键入库：多选商品，每款统一增加 quantity */
    async addStockBatch(ids: number[], quantity: number): Promise<InventoryItem[]> {
      return stockInInventoryItems(ids, quantity)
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
