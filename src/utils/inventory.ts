export function formatMoney(value: number): string {
  return `¥${Number(value || 0).toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`
}

export function formatNumber(value: number): string {
  return Number(value || 0).toLocaleString('zh-CN')
}

export function formatDateTime(value: string | number | Date): string {
  const d = value instanceof Date ? value : new Date(value)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${day} ${hh}:${mm}`
}

export function createInventoryId(): string {
  return `inv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
