<!-- 单个货值环形图面板：左侧环图 + 右侧可滚动全部明细 -->
<template>
  <div class="value-panel">
    <div class="value-panel-head">
      <span class="value-panel-title">{{ title }}</span>
      <span class="value-panel-hint">{{ hint }}</span>
    </div>
    <div class="value-panel-body">
      <div class="value-chart-wrap">
        <div ref="chartRef" class="value-chart"></div>
        <div class="value-chart-center">
          <strong>{{ items.length }}</strong>
          <span>{{ centerLabel }}</span>
        </div>
      </div>
      <div class="value-legend-list">
        <div
          v-for="(item, index) in items"
          :key="item.name"
          class="value-legend-row"
          :title="`${item.name} · ${item.quantity} 件 · ${item.skuCount} 款`"
        >
          <span class="legend-dot" :style="{ backgroundColor: colorAt(index) }"></span>
          <span class="legend-name">{{ item.name }}</span>
          <span class="legend-value">{{ formatMoney(item.value) }}</span>
          <span class="legend-percent">{{ percent(item.value) }}%</span>
        </div>
        <div v-if="!items.length" class="value-legend-empty">暂无数据</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import * as echarts from 'echarts/core'
  import { PieChart } from 'echarts/charts'
  import { TooltipComponent } from 'echarts/components'
  import { CanvasRenderer } from 'echarts/renderers'
  import type { ValueStatItem } from '@/types/inventory'
  import { formatMoney } from '@/utils/inventory'

  echarts.use([PieChart, TooltipComponent, CanvasRenderer])

  defineOptions({ name: 'ValuePiePanel' })

  const props = defineProps<{
    title: string
    hint: string
    items: ValueStatItem[]
    centerLabel: string
    totalValue: number
  }>()

  const chartPalette = [
    '#5b8ff9',
    '#35c2a0',
    '#f2b544',
    '#8b7cf6',
    '#ef7d8f',
    '#3fb8d3',
    '#a3b1c2',
    '#f59e6c',
    '#59c4a5',
    '#7f9cf5'
  ]

  const colorAt = (index: number) => chartPalette[index % chartPalette.length]

  const displayTotal = computed(() => {
    if (props.totalValue > 0) return props.totalValue
    return props.items.reduce((sum, item) => sum + item.value, 0)
  })

  const percent = (value: number) => {
    const total = displayTotal.value
    if (total <= 0) return '0'
    const text = ((value / total) * 100).toFixed(1)
    return text.endsWith('.0') ? text.slice(0, -2) : text
  }

  const chartRef = ref<HTMLDivElement | null>(null)
  let chart: ReturnType<typeof echarts.init> | null = null
  let resizeObserver: ResizeObserver | null = null

  const buildPieOption = () => ({
    animationDuration: 500,
    tooltip: {
      trigger: 'item',
      appendToBody: true,
      backgroundColor: '#fff',
      borderColor: '#e3eaf2',
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: '#334155', fontSize: 12 },
      extraCssText:
        'border-radius:10px;box-shadow:0 8px 24px rgba(31, 61, 92, 0.16);white-space:nowrap;',
      formatter: (params: { dataIndex: number }) => {
        const item = props.items[params.dataIndex]
        if (!item) return ''
        return `${item.name}<br/>${formatMoney(item.value)}（${percent(item.value)}%）<br/>${item.quantity} 件 · ${item.skuCount} 款`
      }
    },
    series: [
      {
        type: 'pie',
        radius: ['58%', '82%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: { borderColor: '#f7f8fa', borderWidth: 2, borderRadius: 4 },
        label: { show: false },
        labelLine: { show: false },
        emphasis: { scale: true, scaleSize: 5 },
        data: props.items.map((item, index) => ({
          name: item.name,
          value: item.value,
          itemStyle: { color: colorAt(index) }
        }))
      }
    ]
  })

  const renderChart = () => {
    void nextTick(() => {
      if (!chartRef.value) return
      if (!chart) chart = echarts.init(chartRef.value)
      chart.resize()
      chart.setOption(buildPieOption(), true)
      resizeObserver?.observe(chartRef.value)
    })
  }

  onMounted(() => {
    resizeObserver = new ResizeObserver(() => chart?.resize())
    renderChart()
  })

  watch(
    () => props.items,
    () => renderChart(),
    { deep: true }
  )

  onBeforeUnmount(() => {
    resizeObserver?.disconnect()
    chart?.dispose()
    chart = null
  })
</script>

<style scoped>
  .value-panel {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 10px 12px;
    background: var(--art-gray-50, #f7f8fa);
    border: 1px solid var(--art-gray-100, #eef1f5);
    border-radius: 14px;
  }

  .value-panel-head {
    display: flex;
    gap: 8px;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  .value-panel-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .value-panel-hint {
    font-size: 11px;
    color: var(--art-gray-400);
  }

  .value-panel-body {
    display: flex;
    gap: 8px;
    align-items: center;
    min-width: 0;
  }

  .value-chart-wrap {
    position: relative;
    flex: none;
    width: 120px;
    height: 120px;
  }

  .value-chart {
    width: 100%;
    height: 100%;
  }

  .value-chart-center {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    pointer-events: none;
  }

  .value-chart-center strong {
    font-size: 20px;
    font-weight: 700;
    line-height: 1;
    color: var(--art-gray-900);
  }

  .value-chart-center span {
    margin-top: 4px;
    font-size: 11px;
    color: var(--art-gray-400);
  }

  .value-legend-list {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    max-height: 120px;
    padding-right: 8px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: #c2cfdf transparent;
  }

  .value-legend-list::-webkit-scrollbar {
    width: 6px;
  }

  .value-legend-list::-webkit-scrollbar-track {
    margin: 4px 0;
    background: transparent;
  }

  .value-legend-list::-webkit-scrollbar-thumb {
    background: linear-gradient(180deg, #cfdae8, #b3c4d8);
    background-clip: padding-box;
    border: 1px solid transparent;
    border-radius: 999px;
  }

  .value-legend-list::-webkit-scrollbar-thumb:hover {
    background: linear-gradient(180deg, #b7c9dd, #94aecb);
    background-clip: padding-box;
    border: 1px solid transparent;
  }

  .value-legend-row {
    display: flex;
    flex: none;
    gap: 6px;
    align-items: center;
    min-width: 0;
    font-size: 11.5px;
    line-height: 22px;
  }

  .legend-dot {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .legend-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--art-gray-700);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .legend-value {
    flex: none;
    font-weight: 600;
    color: var(--art-gray-900);
  }

  .legend-percent {
    flex: none;
    width: 44px;
    color: var(--art-gray-400);
    text-align: right;
  }

  .value-legend-empty {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  @media (width <= 1750px) {
    .value-panel {
      padding: 14px 16px;
    }

    .value-panel-body {
      gap: 16px;
    }

    .value-chart-wrap {
      width: 168px;
      height: 168px;
    }

    .value-chart-center strong {
      font-size: 23px;
    }

    .value-legend-list {
      gap: 5px;
      max-height: 168px;
      padding-right: 10px;
    }

    .value-legend-row {
      gap: 7px;
      font-size: 12px;
      line-height: 24px;
    }
  }

  @media (width <= 760px) {
    .value-panel {
      padding: 10px 12px;
      border-radius: 12px;
    }

    .value-panel-head {
      margin-bottom: 6px;
    }

    .value-panel-title {
      font-size: 13px;
    }

    .value-panel-hint {
      display: none;
    }

    .value-panel-body {
      flex-direction: row;
      gap: 10px;
      align-items: center;
    }

    .value-chart-wrap {
      flex: none;
      align-self: center;
      width: 102px;
      height: 102px;
    }

    .value-chart-center strong {
      font-size: 17px;
    }

    .value-chart-center span {
      margin-top: 2px;
      font-size: 10px;
    }

    .value-legend-list {
      flex: 1;
      gap: 2px;
      width: auto;
      max-height: 104px;
      padding-right: 4px;
    }

    .value-legend-row {
      gap: 5px;
      font-size: 11px;
      line-height: 20px;
    }

    .legend-dot {
      width: 7px;
      height: 7px;
    }

    .legend-percent {
      width: 38px;
      font-size: 10px;
    }
  }
</style>
