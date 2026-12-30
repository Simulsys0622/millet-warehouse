import request from '@/utils/http'

export interface RoleOption {
  code: string
  name: string
}

export interface ManagedUser {
  id: number
  username: string
  displayName: string
  role: string
  roleName: string
  avatar: string
  createdAt: string
  isSelf: boolean
  permissions: string[]
}

export interface ManagedUserListResult {
  roles: RoleOption[]
  users: ManagedUser[]
}

export interface CreateUserParams {
  displayName: string
  username: string
  password: string
  role: string
}

export interface UpdateUserParams {
  displayName?: string
  role?: string
  password?: string
}

export function fetchManagedUsers() {
  return request.get<ManagedUserListResult>({
    url: '/api/users'
  })
}

export function createManagedUser(data: CreateUserParams) {
  return request.post<ManagedUser>({
    url: '/api/users',
    data
  })
}

export function updateManagedUser(id: number, data: UpdateUserParams) {
  return request.put<ManagedUser>({
    url: `/api/users/${id}`,
    data
  })
}

export function deleteManagedUser(id: number) {
  return request.del<null>({
    url: `/api/users/${id}`
  })
}
