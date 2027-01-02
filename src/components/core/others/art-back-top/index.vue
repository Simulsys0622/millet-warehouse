<template>
  <Transition name="back-top-fade">
    <button
      v-show="visible"
      type="button"
      class="art-back-top"
      aria-label="返回顶部"
      title="返回顶部"
      @click="scrollToTop"
    >
      <ElIcon :size="20">
        <Top />
      </ElIcon>
    </button>
  </Transition>
</template>

<script setup lang="ts">
  import { Top } from '@element-plus/icons-vue'

  defineOptions({ name: 'ArtBackTop' })

  const SCROLL_THRESHOLD = 240

  const visible = ref(false)
  let mainEl: HTMLElement | null = null

  const updateVisible = () => {
    const mainTop = mainEl?.scrollTop ?? 0
    const windowTop =
      window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0
    visible.value = Math.max(mainTop, windowTop) >= SCROLL_THRESHOLD
  }

  const scrollToTop = () => {
    if (mainEl && mainEl.scrollTop > 0) {
      mainEl.scrollTo({ top: 0, behavior: 'smooth' })
    }
    if ((window.scrollY || document.documentElement.scrollTop) > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  onMounted(() => {
    mainEl = document.getElementById('app-main')
    mainEl?.addEventListener('scroll', updateVisible, { passive: true })
    window.addEventListener('scroll', updateVisible, { passive: true })
    updateVisible()
  })

  onBeforeUnmount(() => {
    mainEl?.removeEventListener('scroll', updateVisible)
    window.removeEventListener('scroll', updateVisible)
  })
</script>

<style scoped>
  .art-back-top {
    position: fixed;
    right: max(24px, calc(env(safe-area-inset-right) + 16px));
    bottom: max(28px, calc(env(safe-area-inset-bottom) + 20px));
    z-index: 1500;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    padding: 0;
    color: var(--el-text-color-regular);
    cursor: pointer;
    background: var(--el-bg-color-overlay, var(--el-bg-color));
    border: 1px solid var(--el-border-color-light);
    border-radius: 50%;
    box-shadow: var(--el-box-shadow-light);
    transition:
      color 0.18s ease,
      border-color 0.18s ease,
      box-shadow 0.18s ease,
      transform 0.18s ease;
  }

  .art-back-top:hover {
    color: var(--el-color-primary);
    border-color: var(--el-color-primary-light-5);
    box-shadow: var(--el-box-shadow);
    transform: translateY(-2px);
  }

  .art-back-top:active {
    transform: translateY(0);
  }

  .back-top-fade-enter-active,
  .back-top-fade-leave-active {
    transition:
      opacity 0.18s ease,
      transform 0.18s ease;
  }

  .back-top-fade-enter-from,
  .back-top-fade-leave-to {
    opacity: 0;
    transform: translateY(8px);
  }

  @media (width <= 800px) {
    .art-back-top {
      right: max(16px, calc(env(safe-area-inset-right) + 12px));
      bottom: calc(18px + env(safe-area-inset-bottom));
      width: 42px;
      height: 42px;
    }
  }
</style>
