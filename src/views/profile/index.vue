<!-- 个人中心：头像修改与账号资料 -->
<template>
  <div class="profile-page">
    <header class="page-heading">
      <div>
        <h2 class="page-title">个人中心</h2>
        <p class="page-subtitle">管理个人头像与账号显示名称</p>
      </div>
    </header>

    <div class="profile-grid">
      <section class="art-card avatar-card">
        <div class="avatar-ring">
          <img :src="avatarSrc" alt="avatar" @error="avatarFailed = true" />
        </div>
        <h3 class="profile-name">{{ userInfo.userName || '未设置昵称' }}</h3>
        <p class="profile-username">@{{ username }}</p>

        <div class="role-tags">
          <span v-for="role in roles" :key="role" class="role-tag">{{ displayRole(role) }}</span>
        </div>

        <div class="avatar-actions">
          <ElUpload
            :show-file-list="false"
            :disabled="uploadingAvatar"
            :before-upload="beforeAvatarUpload"
            :http-request="handleAvatarUpload"
            accept="image/jpeg,image/png,image/webp,image/gif"
          >
            <ElButton type="primary" :icon="UploadFilled" :loading="uploadingAvatar">
              更换头像
            </ElButton>
          </ElUpload>
          <ElButton
            v-if="avatarUrl"
            plain
            :loading="uploadingAvatar"
            :disabled="uploadingAvatar"
            @click="handleResetAvatar"
          >
            恢复默认头像
          </ElButton>
        </div>
        <p class="avatar-tip">支持 JPG、PNG、WebP、GIF，最大 5MB；选择后立即生效</p>
      </section>

      <section class="art-card info-card">
        <div class="card-head">
          <span class="card-title">账号资料</span>
          <span class="card-sub">登录账号不可修改</span>
        </div>

        <ElForm label-position="top" class="profile-form">
          <ElFormItem label="登录账号">
            <ElInput :model-value="username" disabled />
          </ElFormItem>

          <ElFormItem label="显示名称">
            <ElInput
              v-model="displayNameInput"
              maxlength="20"
              show-word-limit
              placeholder="请输入显示名称"
            />
          </ElFormItem>

          <ElFormItem label="账号角色">
            <div class="role-tags">
              <span v-for="role in roles" :key="role" class="role-tag">{{
                displayRole(role)
              }}</span>
              <span v-if="roles.length === 0" class="info-text">—</span>
            </div>
          </ElFormItem>

          <ElFormItem label="注册时间">
            <span class="info-text">{{ createdAtText }}</span>
          </ElFormItem>

          <div class="form-actions">
            <ElButton
              type="primary"
              :loading="savingName"
              :disabled="!canSaveName || savingName"
              @click="saveDisplayName"
            >
              保存资料
            </ElButton>
          </div>
        </ElForm>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { UploadFilled } from '@element-plus/icons-vue'
  import { ElMessage, type UploadProps } from 'element-plus'
  import { updateUserProfile, uploadAvatarImage } from '@/api/auth'
  import { useUserStore } from '@/store/modules/user'
  import { formatDateTime } from '@/utils/inventory'
  import defaultAvatar from '@/assets/images/user/avatar.webp'

  defineOptions({ name: 'Profile' })

  const userStore = useUserStore()
  const userInfo = computed(() => userStore.info || {})
  const username = computed(() => userInfo.value.username || '—')
  const roles = computed(() => userInfo.value.roles || [])

  const avatarUrl = computed(() => userInfo.value.avatar || '')
  const avatarFailed = ref(false)
  const avatarSrc = computed(() =>
    !avatarFailed.value && avatarUrl.value ? avatarUrl.value : defaultAvatar
  )

  const displayNameInput = ref(userInfo.value.userName || '')
  const uploadingAvatar = ref(false)
  const savingName = ref(false)

  watch(
    () => userInfo.value.avatar,
    () => {
      avatarFailed.value = false
    }
  )

  watch(
    () => userInfo.value.userName,
    (value) => {
      displayNameInput.value = value || ''
    }
  )

  const roleLabel = (role: string) => {
    if (role === 'R_ADMIN' || role === 'R_SUPER') return '管理员'
    return '普通用户'
  }

  const displayRole = (role: string) => userInfo.value.roleName || roleLabel(role)

  const createdAtText = computed(() =>
    userInfo.value.createdAt ? formatDateTime(userInfo.value.createdAt) : '—'
  )

  const canSaveName = computed(() => {
    const name = displayNameInput.value.trim()
    return name.length >= 2 && name.length <= 20 && name !== (userInfo.value.userName || '')
  })

  const beforeAvatarUpload: UploadProps['beforeUpload'] = (rawFile) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(rawFile.type)) {
      ElMessage.warning('只支持 JPG、PNG、WebP、GIF 图片')
      return false
    }
    if (rawFile.size > 5 * 1024 * 1024) {
      ElMessage.warning('头像图片不能超过 5MB')
      return false
    }
    return true
  }

  const handleAvatarUpload: UploadProps['httpRequest'] = async (options) => {
    uploadingAvatar.value = true
    try {
      const uploaded = await uploadAvatarImage(options.file as File)
      const updated = await updateUserProfile({ avatar: uploaded.url })
      userStore.setUserInfo(updated)
      ElMessage.success('头像已更新')
      return { url: uploaded.url }
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '头像上传失败，请稍后重试')
      return {}
    } finally {
      uploadingAvatar.value = false
    }
  }

  const handleResetAvatar = async () => {
    if (!avatarUrl.value || uploadingAvatar.value) return
    uploadingAvatar.value = true
    try {
      const updated = await updateUserProfile({ avatar: '' })
      userStore.setUserInfo(updated)
      ElMessage.success('已恢复默认头像')
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '恢复默认头像失败，请稍后重试')
    } finally {
      uploadingAvatar.value = false
    }
  }

  const saveDisplayName = async () => {
    if (savingName.value || !canSaveName.value) return
    savingName.value = true
    try {
      const updated = await updateUserProfile({ displayName: displayNameInput.value.trim() })
      userStore.setUserInfo(updated)
      displayNameInput.value = updated.userName
      ElMessage.success('资料已保存')
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '保存资料失败，请稍后重试')
    } finally {
      savingName.value = false
    }
  }
</script>

<style scoped>
  .profile-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .page-heading {
    padding: 2px 2px 4px;
  }

  .page-title {
    margin: 0;
    font-size: 24px;
    font-weight: 600;
    color: var(--art-gray-900);
  }

  .page-subtitle {
    margin: 6px 0 0;
    font-size: 13px;
    color: var(--art-gray-500);
  }

  .profile-grid {
    display: grid;
    grid-template-columns: minmax(260px, 320px) minmax(0, 1fr);
    gap: 16px;
    align-items: start;
  }

  .avatar-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 28px 20px 22px;
    text-align: center;
  }

  .avatar-ring {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 110px;
    height: 110px;
    overflow: hidden;
    background: var(--art-gray-100);
    border: 3px solid var(--default-box-color);
    border-radius: 50%;
    box-shadow: 0 6px 20px rgb(50 70 110 / 14%);
  }

  .avatar-ring img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .profile-name {
    margin: 14px 0 0;
    font-size: 17px;
    font-weight: 600;
    color: var(--art-gray-900);
  }

  .profile-username {
    margin: 5px 0 0;
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .role-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .avatar-card .role-tags {
    justify-content: center;
    margin-top: 10px;
  }

  .role-tag {
    display: inline-flex;
    align-items: center;
    height: 22px;
    padding: 0 9px;
    font-size: 11px;
    font-weight: 500;
    color: var(--el-color-primary);
    background: color-mix(in srgb, var(--el-color-primary) 10%, transparent);
    border-radius: 999px;
  }

  .avatar-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: center;
    width: 100%;
    margin-top: 20px;
  }

  .avatar-actions :deep(.el-upload) {
    display: inline-flex;
  }

  .avatar-actions .el-button {
    margin-left: 0;
  }

  .avatar-tip {
    margin: 12px 0 0;
    font-size: 11px;
    line-height: 1.5;
    color: var(--art-gray-400);
  }

  .info-card {
    padding: 22px 24px;
  }

  .card-head {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 10px;
    align-items: baseline;
    padding-bottom: 12px;
    margin-bottom: 16px;
    border-bottom: 1px solid var(--art-gray-200);
  }

  .card-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--art-gray-800);
  }

  .card-sub {
    font-size: 12px;
    color: var(--art-gray-400);
  }

  .profile-form {
    max-width: 520px;
  }

  .profile-form :deep(.el-form-item) {
    margin-bottom: 18px;
  }

  .info-text {
    font-size: 13px;
    color: var(--art-gray-700);
  }

  .form-actions {
    margin-top: 4px;
  }

  .form-actions .el-button {
    min-width: 120px;
  }

  @media (width <= 760px) {
    .profile-page {
      gap: 12px;
    }

    .page-title {
      font-size: 22px;
    }

    .page-subtitle {
      font-size: 12px;
    }

    .profile-grid {
      grid-template-columns: 1fr;
      gap: 12px;
    }

    .avatar-card {
      padding: 20px 16px 18px;
    }

    .avatar-ring {
      width: 92px;
      height: 92px;
    }

    .profile-name {
      margin-top: 10px;
      font-size: 16px;
    }

    .avatar-actions {
      flex-direction: column;
      margin-top: 14px;
    }

    .avatar-actions :deep(.el-upload),
    .avatar-actions :deep(.el-upload .el-button),
    .avatar-actions > .el-button {
      width: 100%;
    }

    .info-card {
      padding: 16px 14px;
    }

    .profile-form {
      max-width: none;
    }

    .form-actions .el-button {
      width: 100%;
    }
  }
</style>
