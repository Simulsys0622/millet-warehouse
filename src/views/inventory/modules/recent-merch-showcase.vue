<!-- 首页最近新增商品展示：按新增时间倒序展示最新周边档案 -->
<template>
  <section v-loading="loading ?? false" class="art-card showcase-card">
    <div class="showcase-head">
      <div class="showcase-caption">
        <span class="showcase-title">最近新增</span>
        <span class="count-badge">{{ recentItems.length }}</span>
        <span class="showcase-hint">按新增时间倒序展示最新周边档案</span>
      </div>
      <ElButton link type="primary" @click="goMerch">
        查看全部周边
        <ElIcon class="link-icon"><ArrowRight /></ElIcon>
      </ElButton>
    </div>

    <div v-if="recentItems.length" class="showcase-grid">
      <button
        v-for="item in recentItems"
        :key="item.id"
        type="button"
        class="showcase-item"
        :title="`查看「${item.name}」详细信息`"
        @click="openDetail(item)"
      >
        <span class="item-cover">
          <span class="item-emoji">{{ getCategoryMeta(item.category).emoji }}</span>
          <img
            v-if="item.imageUrl"
            :key="item.imageUrl"
            :src="item.imageUrl"
            :alt="item.name"
            data-preview-image
            loading="lazy"
            @error="handleImageError"
          />
          <span class="item-new">NEW</span>
        </span>

        <span class="item-info">
          <span class="item-name" :title="item.name">{{ item.name }}</span>
          <span class="item-tags">
            <span
              class="category-pill"
              :style="{
                color: getCategoryMeta(item.category).color,
                backgroundColor: getCategoryMeta(item.category).color + '1a'
              }"
            >
              {{ item.category }}
            </span>
            <span v-if="item.series" class="item-series" :title="item.series">
              {{ item.series }}
            </span>
          </span>
          <span class="item-bottom">
            <span class="item-price">{{ formatMoney(item.price) }}</span>
            <span class="item-time" :title="formatDateTime(item.createdAt)">
              {{ formatShortTime(item.createdAt) }}
            </span>
          </span>
        </span>
      </button>
    </div>

    <ElEmpty v-else-if="!loading" :image-size="64" description="暂无新增周边档案" />

    <ElDialog
      v-model="detailVisible"
      width="min(680px, 94vw)"
      align-center
      class="recent-detail-dialog"
      title="新增商品信息"
      destroy-on-close
    >
      <div v-if="detailItem" class="detail-body">
        <div class="detail-cover">
          <span class="detail-emoji">{{ getCategoryMeta(detailItem.category).emoji }}</span>
          <img
            v-if="detailItem.imageUrl"
            :key="detailItem.imageUrl"
            :src="detailItem.imageUrl"
            :alt="detailItem.name"
            data-preview-image
            @error="handleImageError"
          />
        </div>

        <div class="detail-info">
          <h3 class="detail-name">{{ detailItem.name }}</h3>
          <p class="detail-sku">{{ detailItem.sku }}</p>

          <div class="detail-tags">
            <span class="detail-status" :class="{ 'is-off': detailItem.status === 'off_shelf' }">
              <i></i>{{ getStatusText(detailItem.status) }}
            </span>
            <span
              class="category-pill"
              :style="{
                color: getCategoryMeta(detailItem.category).color,
                backgroundColor: getCategoryMeta(detailItem.category).color + '1a'
              }"
            >
              {{ detailItem.category }}
            </span>
            <span v-if="detailItem.series" class="detail-series">{{ detailItem.series }}</span>
          </div>

          <dl class="detail-grid">
            <div>
              <dt>所属 IP</dt>
              <dd>{{ detailItem.ip }}</dd>
            </div>
            <div>
              <dt>角色</dt>
              <dd>{{ detailItem.role || '—' }}</dd>
            </div>
            <div>
              <dt>成本价</dt>
              <dd class="detail-price">{{ formatMoney(detailItem.price) }}</dd>
            </div>
            <div>
              <dt>可出售库存</dt>
              <dd>{{ detailItem.stock }} 件</dd>
            </div>
            <div>
              <dt>新增时间</dt>
              <dd>{{ formatDateTime(detailItem.createdAt) }}</dd>
            </div>
            <div>
              <dt>最近更新</dt>
              <dd>{{ formatDateTime(detailItem.updatedAt) }}</dd>
            </div>
          </dl>

          <div v-if="detailItem.note" class="detail-note">
            <span class="detail-note-label">备注</span>
            <p>{{ detailItem.note }}</p>
          </div>
        </div>
      </div>

      <template #footer>
        <ElButton @click="detailVisible = false">关闭</ElButton>
        <ElButton v-if="canEdit" type="primary" @click="handleEdit">编辑周边</ElButton>
      </template>
    </ElDialog>
  </section>
</template>

<script setup lang="ts">
  import { ArrowRight } from '@element-plus/icons-vue'
  import type { InventoryItem } from '@/types/inventory'
  import { getCategoryMeta, getStatusText } from '@/config/inventory'
  import { useAuth } from '@/hooks/core/useAuth'
  import { formatDateTime, formatMoney } from '@/utils/inventory'

  const props = defineProps<{
    /** 已按新增时间倒序排列的周边档案 */
    items: InventoryItem[]
    /** 周边档案加载中 */
    loading?: boolean
  }>()

  const emit = defineEmits<{
    (e: 'edit', item: InventoryItem): void
  }>()

  const router = useRouter()
  const { hasAuth } = useAuth()
  const canEdit = computed(() => hasAuth('merch:edit'))

  const DISPLAY_COUNT = 8

  const recentItems = computed(() => props.items.slice(0, DISPLAY_COUNT))

  const detailVisible = ref(false)
  const detailItem = ref<InventoryItem | null>(null)

  const openDetail = (item: InventoryItem) => {
    detailItem.value = item
    detailVisible.value = true
  }

  const handleEdit = () => {
    if (!detailItem.value) return
    const item = detailItem.value
    detailVisible.value = false
    emit('edit', item)
  }

  const goMerch = () => {
    router.push({ name: 'Merch' })
  }

  const handleImageError = (event: Event) => {
    ;(event.target as HTMLImageElement).style.display = 'none'
  }

  /** 卡片上显示 月-日 时:分，完整时间放在 title 与详情弹窗中 */
  const formatShortTime = (value: string) => {
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return '—'
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hh = String(d.getHours()).padStart(2, '0')
    const mm = String(d.getMinutes()).padStart(2, '0')
    return `${m}-${day} ${hh}:${mm}`
  }
</script>

<style scoped>
  .showcase-card {
    padding: 16px 20px 18px;
  }

  .showcase-head {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14px;
  }

  .showcase-caption {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .showcase-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .count-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 24px;
    height: 22px;
    padding: 0 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--el-color-primary);
    background: color-mix(in srgb, var(--el-color-primary) 12%, transparent);
    border-radius: 999px;
  }

  .showcase-hint {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .link-icon {
    margin-left: 4px;
  }

  .showcase-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }

  .showcase-item {
    display: flex;
    gap: 12px;
    align-items: center;
    min-width: 0;
    padding: 10px;
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
    background: var(--default-box-color);
    border: 1px solid var(--art-gray-200);
    border-radius: 12px;
    transition:
      border-color 0.2s ease,
      box-shadow 0.2s ease,
      transform 0.2s ease;
  }

  .showcase-item:hover {
    border-color: color-mix(in srgb, var(--el-color-primary) 45%, var(--art-gray-200));
    box-shadow: 0 8px 20px rgb(50 70 110 / 9%);
    transform: translateY(-2px);
  }

  .showcase-item:focus-visible {
    outline: 2px solid var(--el-color-primary);
    outline-offset: 2px;
  }

  .item-cover {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 78px;
    height: 78px;
    overflow: hidden;
    font-size: 32px;
    background: var(--art-gray-50);
    border: 1px solid var(--art-gray-200);
    border-radius: 10px;
  }

  .item-emoji {
    line-height: 1;
    opacity: 0.9;
  }

  .item-cover img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .item-new {
    position: absolute;
    top: 4px;
    left: 4px;
    padding: 1px 5px;
    font-size: 9px;
    font-weight: 700;
    color: #fff;
    letter-spacing: 0.04em;
    background: #ff6b8a;
    border-radius: 4px;
  }

  .item-info {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  .item-name {
    overflow: hidden;
    font-size: 13px;
    font-weight: 600;
    color: var(--art-gray-900);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .item-tags {
    display: flex;
    gap: 6px;
    align-items: center;
    min-width: 0;
  }

  .category-pill {
    display: inline-flex;
    flex: none;
    align-items: center;
    height: 20px;
    padding: 0 7px;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;
    border-radius: 999px;
  }

  .item-series {
    overflow: hidden;
    font-size: 11px;
    color: var(--art-gray-500);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .item-bottom {
    display: flex;
    gap: 6px;
    align-items: baseline;
    justify-content: space-between;
  }

  .item-price {
    font-size: 13px;
    font-weight: 700;
    color: var(--art-gray-900);
  }

  .item-time {
    flex: none;
    font-size: 11px;
    color: var(--art-gray-400);
  }

  /* ------------------------------- 详情弹窗 ------------------------------- */

  .detail-body {
    display: flex;
    gap: 20px;
    align-items: flex-start;
  }

  .detail-cover {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 220px;
    height: 220px;
    overflow: hidden;
    font-size: 72px;
    background: var(--art-gray-50);
    border: 1px solid var(--art-gray-200);
    border-radius: 14px;
  }

  .detail-emoji {
    line-height: 1;
    opacity: 0.9;
  }

  .detail-cover img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .detail-info {
    flex: 1;
    min-width: 0;
  }

  .detail-name {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--art-gray-900);
  }

  .detail-sku {
    margin: 6px 0 0;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    color: var(--art-gray-400);
    letter-spacing: 0.02em;
  }

  .detail-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    margin-top: 12px;
  }

  .detail-status {
    display: inline-flex;
    gap: 5px;
    align-items: center;
    font-size: 12px;
    color: #20a779;
  }

  .detail-status i {
    width: 7px;
    height: 7px;
    background: currentcolor;
    border-radius: 50%;
    box-shadow: 0 0 0 3px color-mix(in srgb, currentcolor 16%, transparent);
  }

  .detail-status.is-off {
    color: var(--art-gray-400);
  }

  .detail-series {
    display: inline-flex;
    align-items: center;
    height: 20px;
    padding: 0 8px;
    font-size: 11px;
    color: var(--art-gray-500);
    background: var(--art-gray-100);
    border-radius: 999px;
  }

  .detail-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 16px;
    margin: 16px 0 0;
  }

  .detail-grid dt {
    margin: 0;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .detail-grid dd {
    margin: 4px 0 0;
    overflow: hidden;
    font-size: 13px;
    font-weight: 500;
    color: var(--art-gray-800);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .detail-grid .detail-price {
    font-size: 15px;
    font-weight: 700;
    color: var(--art-gray-900);
  }

  .detail-note {
    padding: 10px 12px;
    margin-top: 14px;
    background: var(--art-gray-50);
    border-radius: 10px;
  }

  .detail-note-label {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .detail-note p {
    margin: 4px 0 0;
    font-size: 13px;
    line-height: 1.6;
    color: var(--art-gray-700);
    word-break: break-word;
  }

  @media (width <= 1100px) {
    .showcase-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (width <= 760px) {
    .showcase-card {
      padding: 14px 12px;
    }

    .showcase-head {
      margin-bottom: 10px;
    }

    .showcase-hint {
      display: none;
    }

    .showcase-title {
      font-size: 15px;
    }

    .showcase-grid {
      display: flex;
      gap: 10px;
      padding: 0 2px 4px;
      margin: 0 -2px;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      -webkit-overflow-scrolling: touch;
    }

    .showcase-item {
      flex: 0 0 78%;
      max-width: 280px;
      scroll-snap-align: start;
    }

    .detail-cover {
      width: 180px;
      height: 180px;
      font-size: 56px;
    }

    .detail-name {
      font-size: 16px;
    }

    .detail-body {
      flex-direction: column;
      align-items: center;
    }

    .detail-info {
      width: 100%;
    }
  }
</style>
