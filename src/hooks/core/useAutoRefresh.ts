import { onBeforeUnmount, onMounted, ref } from 'vue'

export interface UseAutoRefreshOptions {
  /** 自动刷新的最小间隔，避免频繁切换窗口时重复请求 */
  minInterval?: number
}

/**
 * 页面数据自动刷新：
 * - 窗口重新获得焦点 / 从后台切回时自动刷新
 * - 弹窗打开时跳过自动刷新，避免打断编辑
 * - 提供手动刷新与上次更新时间
 */
export function useAutoRefresh(
  onRefresh: () => Promise<unknown> | unknown,
  options: UseAutoRefreshOptions = {}
) {
  const minInterval = options.minInterval ?? 10_000
  const refreshing = ref(false)
  const lastUpdatedAt = ref<Date | null>(null)

  let inFlight: Promise<void> | null = null
  let lastRunAt = 0

  const hasOpenOverlay = () => {
    const overlays = Array.from(document.querySelectorAll<HTMLElement>('.el-overlay'))
    for (const overlay of overlays) {
      if (getComputedStyle(overlay).display !== 'none') return true
    }
    return false
  }

  const run = async (force = false) => {
    if (inFlight) return inFlight
    if (!force && Date.now() - lastRunAt < minInterval) return

    lastRunAt = Date.now()
    refreshing.value = true
    inFlight = (async () => {
      try {
        await onRefresh()
        lastUpdatedAt.value = new Date()
      } catch {
        // 页面内部已统一提示错误，这里只负责避免未处理的 Promise 异常
      } finally {
        refreshing.value = false
        inFlight = null
      }
    })()
    return inFlight
  }

  const manualRefresh = () => run(true)

  const handleWake = () => {
    if (document.visibilityState === 'hidden') return
    if (hasOpenOverlay()) return
    void run(false)
  }

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') handleWake()
  }

  const handleFocus = () => handleWake()

  /** 页面首次加载完成后调用，记录更新时间并开始计算自动刷新间隔 */
  const markUpdated = () => {
    lastRunAt = Date.now()
    lastUpdatedAt.value = new Date()
  }

  onMounted(() => {
    window.addEventListener('focus', handleFocus)
    window.addEventListener('pageshow', handleFocus)
    document.addEventListener('visibilitychange', handleVisibilityChange)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('focus', handleFocus)
    window.removeEventListener('pageshow', handleFocus)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  })

  return {
    refreshing,
    lastUpdatedAt,
    manualRefresh,
    markUpdated
  }
}
