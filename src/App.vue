<template>
  <ElConfigProvider
    size="default"
    :locale="locales[language]"
    :z-index="3000"
    :card="{
      shadow: 'never'
    }"
  >
    <RouterView></RouterView>
    <ElImageViewer
      v-if="imagePreviewVisible"
      :url-list="[imagePreviewUrl]"
      :initial-index="0"
      :z-index="5000"
      hide-on-click-modal
      teleported
      @close="imagePreviewVisible = false"
    />
  </ElConfigProvider>
</template>

<script setup lang="ts">
  import { useUserStore } from './store/modules/user'
  import zh from 'element-plus/es/locale/lang/zh-cn'
  import en from 'element-plus/es/locale/lang/en'
  import { systemUpgrade } from './utils/sys'
  import { toggleTransition } from './utils/ui/animation'
  import { checkStorageCompatibility } from './utils/storage'
  import { initializeTheme } from './hooks/core/useTheme'

  const userStore = useUserStore()
  const { language } = storeToRefs(userStore)

  const locales = {
    zh: zh,
    en: en
  }

  const imagePreviewVisible = ref(false)
  const imagePreviewUrl = ref('')

  /** 全局图片放大：给商品图加 data-preview-image 即可点击查看大图 */
  const handlePreviewImageClick = (event: MouseEvent) => {
    const target = event.target
    if (!(target instanceof HTMLImageElement) || !target.matches('img[data-preview-image]')) return
    const src = target.currentSrc || target.src
    if (!src) return
    event.preventDefault()
    event.stopPropagation()
    imagePreviewUrl.value = src
    imagePreviewVisible.value = true
  }

  onBeforeMount(() => {
    toggleTransition(true)
    initializeTheme()
  })

  onMounted(() => {
    checkStorageCompatibility()
    toggleTransition(false)
    systemUpgrade()
    document.addEventListener('click', handlePreviewImageClick, true)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('click', handlePreviewImageClick, true)
  })
</script>

<style>
  img[data-preview-image] {
    cursor: zoom-in;
  }
</style>
