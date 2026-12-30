import request from '@/utils/http'

export interface ManagedRole {
  id: number
  code: string
  name: string
  description: string
  permissions: string[]
  menus: string[]
  userCount: number
  builtin: boolean
  isSuper: boolean
  createdAt: string
}

export interface ManagedRoleListResult {
  permissions: string[]
  menus: string[]
  roles: ManagedRole[]
}

export interface CreateRoleParams {
  name: string
  code?: string
  description?: string
  permissions: string[]
  menus: string[]
}

export interface UpdateRoleParams {
  name?: string
  description?: string
  permissions?: string[]
  menus?: string[]
}

export function fetchManagedRoles() {
  return request.get<ManagedRoleListResult>({
    url: '/api/roles'
  })
}

export function createManagedRole(data: CreateRoleParams) {
  return request.post<ManagedRole>({
    url: '/api/roles',
    data
  })
}

export function updateManagedRole(id: number, data: UpdateRoleParams) {
  return request.put<ManagedRole>({
    url: `/api/roles/${id}`,
    data
  })
}

export function deleteManagedRole(id: number) {
  return request.del<null>({
    url: `/api/roles/${id}`
  })
}
