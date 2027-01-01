<!-- 库存货值分布：IP / 品类 / 款型 / 主题 / 角色五维环形图 -->
<template>
  <section class="art-card value-stats-card">
    <div class="value-stats-head">
      <div>
        <div class="value-stats-title">库存货值分布</div>
        <div class="value-stats-sub">{{ subtitle }}</div>
      </div>
      <div class="value-stats-total">
        <span>合计货值</span>
        <strong>{{ formatMoney(stats.totalValue) }}</strong>
      </div>
    </div>

    <div v-if="hasData" class="value-stats-panels">
      <ValuePiePanel
        title="按 IP"
        hint="全部 IP · 货值与占比"
        :items="stats.byIp"
        center-label="IP"
        :total-value="displayTotal"
      />
      <ValuePiePanel
        title="按品类"
        hint="全部品类 · 货值与占比"
        :items="stats.byCategory"
        center-label="品类"
        :total-value="displayTotal"
      />
      <ValuePiePanel
        title="按款型"
        hint="全部款型 · 货值与占比"
        :items="stats.bySeries"
        center-label="款型"
        :total-value="displayTotal"
      />
      <ValuePiePanel
        title="按主题"
        hint="全部主题 · 货值与占比"
        :items="stats.byTheme"
        center-label="主题"
        :total-value="displayTotal"
      />
      <ValuePiePanel
        title="按角色"
        hint="全部角色 · 货值与占比"
        :items="stats.byRole"
        center-label="角色"
        :total-value="displayTotal"
      />
    </div>

    <ElEmpty v-else description="暂无可统计的库存货值" :image-size="60" />
  </section>
</template>

<script setup lang="ts">
  import type { ValueStats } from '@/types/inventory'
  import { formatMoney } from '@/utils/inventory'
  import ValuePiePanel from './value-pie-panel.vue'

  defineOptions({ name: 'ValueStatsCard' })

  const props = withDefaults(
    defineProps<{
      stats: ValueStats
      subtitle?: string
    }>(),
    { subtitle: '按当前库存货值汇总' }
  )

  const hasData = computed(
    () =>
      props.stats.byIp.length > 0 ||
      props.stats.byCategory.length > 0 ||
      props.stats.bySeries.length > 0 ||
      props.stats.byTheme.length > 0 ||
      props.stats.byRole.length > 0
  )

  const displayTotal = computed(() => {
    const total = props.stats.totalValue
    if (total > 0) return total
    return props.stats.byCategory.reduce((sum, item) => sum + item.value, 0)
  })
</script>

<style scoped>
  .value-stats-card {
    padding: 18px 20px;
  }

  .value-stats-head {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 16px;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 16px;
  }

  .value-stats-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .value-stats-sub {
    margin-top: 4px;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .value-stats-total {
    display: flex;
    flex-direction: column;
    gap: 3px;
    align-items: flex-end;
  }

  .value-stats-total span {
    font-size: 11px;
    color: var(--art-gray-400);
    letter-spacing: 0.04em;
  }

  .value-stats-total strong {
    font-size: 24px;
    font-weight: 700;
    line-height: 1.1;
    color: #18a378;
  }

  .value-stats-panels {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 10px;
    align-items: start;
  }

  @media (width <= 1750px) {
    .value-stats-panels {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
  }

  @media (width <= 1000px) {
    .value-stats-panels {
      grid-template-columns: 1fr;
    }
  }

  @media (width <= 760px) {
    .value-stats-card {
      padding: 14px 12px;
    }

    .value-stats-total {
      align-items: flex-start;
    }
  }
</style>
