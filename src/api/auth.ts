import request from '@/utils/http'

/**
 * 登录
 * @param params 登录参数
 * @returns 登录响应
 */
export function fetchLogin(params: Api.Auth.LoginParams) {
  return request.post<Api.Auth.LoginResponse>({
    url: '/api/auth/login',
    params
    // showSuccessMessage: true // 显示成功消息
    // showErrorMessage: false // 不显示错误消息
  })
}

export interface RegisterParams {
  userName: string
  displayName: string
  password: string
}

/** 注册新账号（默认普通用户） */
export function fetchRegister(params: RegisterParams) {
  return request.post<{ userId: number; userName: string }>({
    url: '/api/auth/register',
    params
  })
}

/**
 * 获取用户信息
 * @returns 用户信息
 */
export function fetchGetUserInfo() {
  return request.get<Api.Auth.UserInfo>({
    url: '/api/user/info'
    // 自定义请求头
    // headers: {
    //   'X-Custom-Header': 'your-custom-value'
    // }
  })
}

export interface UpdateProfileParams {
  displayName?: string
  avatar?: string
}

/** 更新个人资料（显示名称 / 头像） */
export function updateUserProfile(data: UpdateProfileParams) {
  return request.put<Api.Auth.UserInfo>({
    url: '/api/user/profile',
    data,
    showErrorMessage: false
  })
}

export interface UploadAvatarResult {
  url: string
}

/** 上传头像图片，返回头像地址 */
export function uploadAvatarImage(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<UploadAvatarResult>({
    url: '/api/uploads/avatar',
    data: formData,
    showErrorMessage: false
  })
}
