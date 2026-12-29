<!-- 用户菜单 -->
<template>
  <ElPopover
    ref="userMenuPopover"
    placement="bottom-end"
    :width="248"
    :hide-after="0"
    :offset="10"
    :trigger="isMobile ? 'click' : 'hover'"
    :show-arrow="false"
    popper-class="user-menu-popover"
    popper-style="padding: 0; border-radius: 16px; overflow: hidden;"
  >
    <template #reference>
      <img
        class="size-8.5 mr-5 c-p rounded-full max-sm:w-6.5 max-sm:h-6.5 max-sm:mr-[16px] object-cover"
        :src="avatarSrc"
        alt="avatar"
        title="个人中心"
        @error="avatarFailed = true"
      />
    </template>
    <template #default>
      <div class="user-menu-card">
        <div class="user-menu-profile">
          <img
            class="user-menu-avatar"
            :src="avatarSrc"
            alt="avatar"
            @error="avatarFailed = true"
          />
          <div class="user-menu-meta">
            <div class="user-menu-name">{{ userInfo.userName }}</div>
            <div class="user-menu-sub">
              <span>@{{ userInfo.username || '—' }}</span>
              <span v-if="roleText" class="user-menu-role">{{ roleText }}</span>
            </div>
          </div>
        </div>

        <div class="user-menu-actions">
          <button type="button" class="user-menu-item" @click="goProfile">
            <span class="user-menu-item-icon">
              <ElIcon><User /></ElIcon>
            </span>
            <span class="user-menu-item-text">个人中心</span>
          </button>
          <button type="button" class="user-menu-item is-danger" @click="loginOut">
            <span class="user-menu-item-icon">
              <ElIcon><SwitchButton /></ElIcon>
            </span>
            <span class="user-menu-item-text">退出登录</span>
          </button>
        </div>
      </div>
    </template>
  </ElPopover>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import { useMediaQuery } from '@vueuse/core'
  import { SwitchButton, User } from '@element-plus/icons-vue'
  import { ElMessageBox } from 'element-plus'
  import { useUserStore } from '@/store/modules/user'
  import defaultAvatar from '@/assets/images/user/avatar.webp'

  defineOptions({ name: 'ArtUserMenu' })

  const { t } = useI18n()
  const router = useRouter()
  const userStore = useUserStore()
  const isMobile = useMediaQuery('(max-width: 760px)')

  const { getUserInfo: userInfo } = storeToRefs(userStore)
  const userMenuPopover = ref()
  const avatarFailed = ref(false)

  const roleText = computed(() => {
    const roles = userInfo.value.roles || []
    if (roles.length === 0) return ''
    return roles.includes('R_ADMIN') || roles.includes('R_SUPER') ? '管理员' : '普通用户'
  })

  watch(
    () => userInfo.value.avatar,
    () => {
      avatarFailed.value = false
    }
  )

  const avatarSrc = computed(() =>
    !avatarFailed.value && userInfo.value.avatar ? userInfo.value.avatar : defaultAvatar
  )

  const goProfile = (): void => {
    closeUserMenu()
    router.push({ name: 'Profile' })
  }

  /**
   * 用户登出确认
   */
  const loginOut = (): void => {
    closeUserMenu()
    setTimeout(() => {
      ElMessageBox.confirm(t('common.logOutTips'), t('common.tips'), {
        confirmButtonText: t('common.confirm'),
        cancelButtonText: t('common.cancel'),
        customClass: 'login-out-dialog'
      }).then(() => {
        userStore.logOut()
      })
    }, 200)
  }

  /**
   * 关闭用户菜单弹出层
   */
  const closeUserMenu = (): void => {
    setTimeout(() => {
      userMenuPopover.value?.hide()
    }, 100)
  }
</script>

<style scoped>
  .user-menu-card {
    padding: 8px;
    background: var(--default-box-color);
  }

  .user-menu-profile {
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 10px 8px 12px;
  }

  .user-menu-avatar {
    flex: none;
    width: 42px;
    height: 42px;
    object-fit: cover;
    border: 2px solid var(--default-box-color);
    border-radius: 50%;
    box-shadow: 0 4px 12px rgb(50 70 110 / 14%);
  }

  .user-menu-meta {
    min-width: 0;
  }

  .user-menu-name {
    overflow: hidden;
    font-size: 14px;
    font-weight: 600;
    color: var(--art-gray-900);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .user-menu-sub {
    display: flex;
    gap: 6px;
    align-items: center;
    margin-top: 4px;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .user-menu-role {
    padding: 1px 6px;
    font-size: 10px;
    font-weight: 500;
    color: var(--el-color-primary);
    background: color-mix(in srgb, var(--el-color-primary) 10%, transparent);
    border-radius: 999px;
  }

  .user-menu-actions {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-top: 6px;
    border-top: 1px solid var(--art-gray-200);
  }

  .user-menu-item {
    display: flex;
    gap: 10px;
    align-items: center;
    width: 100%;
    padding: 7px 8px;
    font: inherit;
    font-size: 13px;
    color: var(--art-gray-700);
    text-align: left;
    cursor: pointer;
    background: transparent;
    border: 0;
    border-radius: 10px;
    transition:
      background-color 0.18s ease,
      color 0.18s ease;
  }

  .user-menu-item:hover {
    color: var(--art-gray-900);
    background: var(--art-gray-100);
  }

  .user-menu-item-icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    font-size: 15px;
    color: var(--art-gray-500);
    background: var(--art-gray-100);
    border-radius: 8px;
    transition:
      background-color 0.18s ease,
      color 0.18s ease;
  }

  .user-menu-item:hover .user-menu-item-icon {
    color: var(--el-color-primary);
    background: color-mix(in srgb, var(--el-color-primary) 10%, transparent);
  }

  .user-menu-item-text {
    flex: 1;
  }

  .user-menu-item.is-danger {
    color: #e56060;
  }

  .user-menu-item.is-danger:hover {
    color: #d94c4c;
    background: rgb(229 96 96 / 8%);
  }

  .user-menu-item.is-danger .user-menu-item-icon {
    color: #e56060;
    background: rgb(229 96 96 / 10%);
  }

  .user-menu-item.is-danger:hover .user-menu-item-icon {
    color: #d94c4c;
    background: rgb(229 96 96 / 14%);
  }
</style>
