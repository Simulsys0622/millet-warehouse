<!-- 登录页面：爱弥斯 · 星辉长航 -->
<template>
  <div class="login-page flex w-full h-screen">
    <LoginLeftView />

    <div class="login-right relative flex-1">
      <span class="right-glow right-glow-pink" aria-hidden="true"></span>
      <span class="right-glow right-glow-cyan" aria-hidden="true"></span>

      <AuthTopBar />

      <div class="auth-right-wrap login-card">
        <div class="form">
          <div class="login-heading">
            <span class="heading-chip">
              <span class="chip-dot"></span>
              AEMEATH · STARLIGHT SIGNAL
            </span>
            <h3 class="title">{{ $t('login.title') }}</h3>
            <p class="sub-title">{{ $t('login.subTitle') }}</p>
          </div>

          <ElForm
            ref="formRef"
            class="login-form"
            :model="formData"
            :rules="rules"
            :key="formKey"
            @keyup.enter="handleSubmit"
          >
            <ElFormItem prop="username">
              <ElInput
                v-model.trim="formData.username"
                :prefix-icon="User"
                :placeholder="$t('login.placeholder.username')"
                autocomplete="username"
              />
            </ElFormItem>
            <ElFormItem prop="password">
              <ElInput
                v-model.trim="formData.password"
                :prefix-icon="Lock"
                :placeholder="$t('login.placeholder.password')"
                type="password"
                autocomplete="current-password"
                show-password
              />
            </ElFormItem>

            <div class="login-options">
              <ElCheckbox v-model="formData.rememberAccount">{{
                $t('login.rememberAccount')
              }}</ElCheckbox>
              <span class="secure-note"><i></i>STARLIGHT LINK</span>
            </div>

            <div class="login-action">
              <ElButton
                class="login-submit w-full"
                type="primary"
                @click="handleSubmit"
                :loading="loading"
                v-ripple
              >
                {{ $t('login.btnText') }}
              </ElButton>
            </div>

            <div class="login-footer">
              <span>{{ $t('login.noAccount') }}</span>
              <RouterLink class="register-link" :to="{ name: 'Register' }">{{
                $t('login.register')
              }}</RouterLink>
            </div>
          </ElForm>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { Lock, User } from '@element-plus/icons-vue'
  import { useUserStore } from '@/store/modules/user'
  import { useI18n } from 'vue-i18n'
  import { HttpError } from '@/utils/http/error'
  import { fetchLogin } from '@/api/auth'
  import { StorageConfig } from '@/utils/storage/storage-config'
  import type { FormInstance, FormRules } from 'element-plus'

  defineOptions({ name: 'Login' })

  const { t, locale } = useI18n()
  const formKey = ref(0)

  // 监听语言切换，重置表单
  watch(locale, () => {
    formKey.value++
  })

  const userStore = useUserStore()
  const router = useRouter()
  const route = useRoute()

  const formRef = ref<FormInstance>()

  const rememberedUsername = localStorage.getItem(StorageConfig.REMEMBER_USERNAME_KEY) || ''

  const formData = reactive({
    username: rememberedUsername,
    password: '',
    rememberAccount: true
  })

  watch(
    () => formData.rememberAccount,
    (remember) => {
      if (!remember) {
        localStorage.removeItem(StorageConfig.REMEMBER_USERNAME_KEY)
      }
    }
  )

  const rules = computed<FormRules>(() => ({
    username: [{ required: true, message: t('login.placeholder.username'), trigger: 'blur' }],
    password: [{ required: true, message: t('login.placeholder.password'), trigger: 'blur' }]
  }))

  const loading = ref(false)

  const handleSubmit = async () => {
    if (!formRef.value || loading.value) return

    try {
      // 表单验证
      const valid = await formRef.value.validate()
      if (!valid) return

      loading.value = true

      // 登录请求
      const { username, password } = formData

      const { token, refreshToken } = await fetchLogin({
        userName: username,
        password
      })

      // 验证token
      if (!token) {
        throw new Error('Login failed - no token received')
      }

      // 存储 token 和登录状态
      userStore.setToken(token, refreshToken)
      userStore.setLoginStatus(true)

      // 仅记住账号，不保存密码
      if (formData.rememberAccount) {
        localStorage.setItem(StorageConfig.REMEMBER_USERNAME_KEY, username)
      } else {
        localStorage.removeItem(StorageConfig.REMEMBER_USERNAME_KEY)
      }

      // 获取 redirect 参数，如果存在则跳转到指定页面，否则跳转到首页
      const redirect = route.query.redirect as string
      router.push(redirect || '/')
    } catch (error) {
      // 处理 HttpError
      if (error instanceof HttpError) {
        // console.log(error.code)
      } else {
        // 处理非 HttpError
        // ElMessage.error('登录失败，请稍后重试')
        console.error('[Login] Unexpected error:', error)
      }
    } finally {
      loading.value = false
    }
  }
</script>

<style scoped>
  @import './style.css';
</style>

<style lang="scss" scoped>
  .login-page {
    background: #050716;
  }

  .login-right {
    overflow: hidden;
    background:
      radial-gradient(
        circle at 86% 6%,
        color-mix(in srgb, #ff8fd0 16%, transparent),
        transparent 38%
      ),
      radial-gradient(
        circle at 12% 96%,
        color-mix(in srgb, #6fdcff 20%, transparent),
        transparent 44%
      ),
      var(--default-box-color);

    &::before {
      position: absolute;
      inset: 0;
      pointer-events: none;
      content: '';
      background-image: radial-gradient(
        color-mix(in srgb, var(--art-gray-400) 38%, transparent) 1px,
        transparent 1px
      );
      background-size: 26px 26px;
      opacity: 0.32;
      mask-image: linear-gradient(to bottom, #000, transparent 68%);
    }
  }

  .right-glow {
    position: absolute;
    pointer-events: none;
    filter: blur(72px);
    border-radius: 50%;
    opacity: 0.62;
  }

  .right-glow-pink {
    top: -130px;
    right: -110px;
    width: 320px;
    height: 320px;
    background: rgb(255 143 208 / 38%);
    animation: rightGlow 10s ease-in-out infinite alternate;
  }

  .right-glow-cyan {
    bottom: -150px;
    left: -110px;
    width: 360px;
    height: 360px;
    background: rgb(111 220 255 / 32%);
    animation: rightGlow 12s ease-in-out -4s infinite alternate-reverse;
  }

  .login-card {
    z-index: 2;
    box-sizing: border-box;
    width: min(440px, calc(100% - 40px));
    height: min(520px, calc(100vh - 40px));
    padding: 34px 36px 28px;
    overflow: hidden;
    background: color-mix(in srgb, var(--default-box-color) 88%, transparent);
    backdrop-filter: blur(24px);
    border: 1px solid color-mix(in srgb, #9fb8ff 26%, transparent);
    border-radius: 28px;
    box-shadow:
      0 32px 84px -36px rgb(45 68 150 / 48%),
      0 1px 0 rgb(255 255 255 / 65%) inset;

    &::before {
      position: absolute;
      top: 0;
      right: 34px;
      left: 34px;
      height: 2px;
      content: '';
      background: linear-gradient(90deg, transparent, #ff8fd0, #9c8cff, #6fe0ff, transparent);
      border-radius: 0 0 999px 999px;
      opacity: 0.9;
    }

    .form {
      display: flex;
      flex-direction: column;
      height: 100%;
      padding: 6px 0 0;
    }
  }

  .login-heading {
    .heading-chip {
      display: inline-flex;
      gap: 8px;
      align-items: center;
      height: 26px;
      padding: 0 12px;
      font-size: 9.5px;
      font-weight: 600;
      color: color-mix(in srgb, #8c6cf0 72%, var(--art-gray-700));
      letter-spacing: 0.18em;
      background: color-mix(in srgb, #ff8fd0 9%, transparent);
      border: 1px solid color-mix(in srgb, #c7a4ff 34%, transparent);
      border-radius: 999px;
    }

    .chip-dot {
      width: 5px;
      height: 5px;
      background: linear-gradient(135deg, #ff7fc7, #6fdfff);
      border-radius: 50%;
      box-shadow: 0 0 8px #ff8fd0;
      animation: chipPulse 2.2s ease-in-out infinite;
    }

    .title {
      margin-top: 18px;
      font-size: 32px;
      font-weight: 700;
      color: var(--art-gray-900);
      letter-spacing: 0.02em;
    }

    .sub-title {
      margin-top: 9px;
      font-size: 13px;
      line-height: 1.7;
      color: var(--art-gray-500);
    }
  }

  .login-form {
    margin-top: 28px;

    :deep(.el-form-item) {
      margin-bottom: 20px;
    }

    :deep(.el-input) {
      height: 46px;
    }

    :deep(.el-input__wrapper) {
      height: 46px;
      padding: 1px 14px;
      background: color-mix(in srgb, var(--default-box-color) 88%, transparent);
      border-radius: 13px;
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--art-gray-400) 34%, transparent) inset;
      transition:
        box-shadow 0.2s ease,
        background-color 0.2s ease;
    }

    :deep(.el-input__wrapper:hover) {
      box-shadow: 0 0 0 1px color-mix(in srgb, #9c8cff 58%, transparent) inset;
    }

    :deep(.el-input__wrapper.is-focus) {
      background: var(--default-box-color);
      box-shadow:
        0 0 0 1.5px #9c8cff inset,
        0 0 0 4px rgb(156 140 255 / 14%);
    }

    :deep(.el-input__inner) {
      height: 44px;
      font-size: 14px;
      letter-spacing: 0.01em;
    }

    :deep(.el-input__prefix) {
      font-size: 17px;
      color: color-mix(in srgb, #8e8cff 62%, var(--art-gray-500));
    }

    :deep(.el-form-item__error) {
      padding-top: 4px;
    }
  }

  .login-options {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: -4px 2px 0;
    font-size: 13px;

    :deep(.el-checkbox__label) {
      font-size: 13px;
      color: var(--art-gray-600);
    }

    :deep(.el-checkbox__inner) {
      border-radius: 5px;
    }
  }

  .secure-note {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    font-size: 8.5px;
    font-weight: 600;
    color: var(--art-gray-400);
    letter-spacing: 0.2em;

    i {
      width: 5px;
      height: 5px;
      background: #3fd6a0;
      border-radius: 50%;
      box-shadow: 0 0 8px #3fd6a0;
    }
  }

  .login-action {
    margin-top: 24px;
  }

  .login-submit.el-button {
    height: 46px;
    font-size: 15px;
    font-weight: 600;
    color: #fff;
    letter-spacing: 0.14em;
    background: linear-gradient(100deg, #ff7bc5 0%, #a77cff 48%, #55c8ff 100%);
    background-size: 180% 100%;
    border: none;
    border-radius: 13px;
    box-shadow: 0 14px 30px -12px rgb(167 124 255 / 70%);
    transition:
      transform 0.2s ease,
      box-shadow 0.2s ease,
      filter 0.2s ease;
    animation: submitSheen 6s ease infinite;

    --el-button-bg-color: transparent;
    --el-button-border-color: transparent;
    --el-button-hover-bg-color: transparent;
    --el-button-hover-border-color: transparent;
    --el-button-active-bg-color: transparent;
    --el-button-active-border-color: transparent;

    &:hover {
      filter: brightness(1.06);
      box-shadow: 0 18px 36px -12px rgb(255 123 197 / 62%);
      transform: translateY(-1px);
    }

    &:active {
      transform: translateY(0);
    }

    :deep(span) {
      letter-spacing: 0.14em;
    }
  }

  .login-footer {
    display: flex;
    gap: 6px;
    justify-content: center;
    margin-top: 24px;
    font-size: 13px;
    color: var(--art-gray-500);

    .register-link {
      font-weight: 600;
      color: transparent;
      text-decoration: none;
      background: linear-gradient(95deg, #ff6ab8, #8f7dff 55%, #38bdf8);
      background-clip: text;
      -webkit-text-fill-color: transparent;
      transition: filter 0.2s ease;

      &:hover {
        filter: brightness(1.12);
      }
    }
  }

  @keyframes rightGlow {
    0% {
      opacity: 0.45;
      transform: translate3d(0, 0, 0) scale(1);
    }

    100% {
      opacity: 0.75;
      transform: translate3d(-18px, 16px, 0) scale(1.1);
    }
  }

  @keyframes chipPulse {
    0%,
    100% {
      opacity: 1;
      transform: scale(1);
    }

    50% {
      opacity: 0.55;
      transform: scale(0.7);
    }
  }

  @keyframes submitSheen {
    0%,
    100% {
      background-position: 0% 50%;
    }

    50% {
      background-position: 100% 50%;
    }
  }

  @media only screen and (width <= 640px) {
    .login-card {
      width: calc(100% - 32px);
      height: min(540px, calc(100vh - 24px));
      padding: 28px 22px 22px;
      border-radius: 24px;
    }

    .login-heading {
      .title {
        padding-top: 0;
        font-size: 28px;
      }
    }

    .login-form {
      margin-top: 24px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .right-glow,
    .chip-dot,
    .login-submit.el-button {
      animation: none;
    }
  }
</style>
