import request from '@/utils/http'

export interface OperationLogQuery {
  current: number
  size: number
  keyword?: string
  module?: string
  startDate?: string
  endDate?: string
}

export interface OperationLogItem {
  id: number
  userId: number
  username: string
  displayName: string
  module: string
  action: string
  targetType: string
  targetId: number | null
  targetName: string
  summary: string
  detail: unknown
  createdAt: string
  dateKey: string
}

export interface OperationLogResult {
  total: number
  items: OperationLogItem[]
}

export function fetchOperationLogs(params: OperationLogQuery) {
  return request.get<OperationLogResult>({
    url: '/api/logs',
    params
  })
}
