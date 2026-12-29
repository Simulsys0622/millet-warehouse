import request from '@/utils/http'
import type {
  SaleForm,
  SaleRecord,
  SalesPageQuery,
  SalesPageResult,
  SalesStats
} from '@/types/sales'

/** 销售记录分页列表（含当前筛选汇总） */
export function fetchSalesPage(params: SalesPageQuery) {
  return request.get<SalesPageResult>({
    url: '/api/sales',
    params,
    showErrorMessage: false
  })
}

/** 工作台收入统计 */
export function fetchSalesStats() {
  return request.get<SalesStats>({
    url: '/api/sales/stats',
    showErrorMessage: false
  })
}

/** 记录一笔售出：后端校验库存并自动扣减 */
export function createSale(data: SaleForm) {
  return request.post<SaleRecord>({
    url: '/api/sales',
    data,
    showErrorMessage: false
  })
}

/** 撤销售出并恢复库存 */
export function deleteSale(id: number) {
  return request.del<null>({
    url: `/api/sales/${id}`,
    showErrorMessage: false
  })
}
