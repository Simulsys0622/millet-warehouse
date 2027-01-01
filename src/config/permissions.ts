export interface PermissionAction {
  key: string
  label: string
  desc: string
}

export interface PermissionMenuNode {
  /** 菜单栏权限标识 */
  key: string
  label: string
  desc: string
  /** 该菜单下的操作权限 */
  actions: PermissionAction[]
}

/** 权限树分组：与侧边栏目录保持一致；分组本身不单独占用权限标识 */
export interface PermissionMenuSection {
  key: string
  /** 有分组名称时展示为文件夹行；不填则直接展示菜单节点 */
  label?: string
  desc?: string
  menus: PermissionMenuNode[]
}

const workbenchMenu: PermissionMenuNode = {
  key: 'menu:workbench',
  label: '工作台',
  desc: '库存与收入概览、收入趋势',
  actions: []
}

const inventoryMenu: PermissionMenuNode = {
  key: 'menu:inventory',
  label: '库存管理',
  desc: '可出售库存列表、快速入库与售出',
  actions: [
    {
      key: 'inventory:sell',
      label: '售出',
      desc: '在库存管理中记录售出'
    },
    {
      key: 'inventory:edit',
      label: '编辑',
      desc: '编辑库存、快速入库'
    },
    {
      key: 'inventory:remove',
      label: '移除',
      desc: '将商品移出可出售库存、批量删除'
    }
  ]
}

const collectionMenu: PermissionMenuNode = {
  key: 'menu:collection',
  label: '我的库存',
  desc: '每个账号独立的个人库存，不参与出售',
  actions: []
}

const merchMenu: PermissionMenuNode = {
  key: 'menu:merch',
  label: '周边管理',
  desc: '周边档案与商品图片维护',
  actions: [
    { key: 'merch:add', label: '新增周边', desc: '新增周边档案与上传商品图' },
    { key: 'merch:edit', label: '编辑周边', desc: '修改周边档案信息与商品图' },
    { key: 'merch:delete', label: '删除周边', desc: '删除周边档案' }
  ]
}

const masterDataMenu: PermissionMenuNode = {
  key: 'menu:master-data',
  label: '资料管理',
  desc: '款型 / 品类 / 主题 / 角色字典',
  actions: [
    { key: 'master-data:add', label: '新增资料', desc: '新增款型、品类与角色' },
    { key: 'master-data:edit', label: '编辑与排序', desc: '修改名称、排序与资料信息' },
    { key: 'master-data:delete', label: '删除资料', desc: '删除未使用的资料' }
  ]
}

const salesMenu: PermissionMenuNode = {
  key: 'menu:sales',
  label: '销售记录',
  desc: '售出明细与撤销销售',
  actions: [{ key: 'sales:edit', label: '记录与撤销售出', desc: '记录售出、撤销售出记录' }]
}

const usersMenu: PermissionMenuNode = {
  key: 'menu:users',
  label: '用户管理',
  desc: '账号列表、新增账号与角色分配',
  actions: []
}

const rolesMenu: PermissionMenuNode = {
  key: 'menu:roles',
  label: '角色管理',
  desc: '角色与菜单、操作权限配置',
  actions: []
}

const logsMenu: PermissionMenuNode = {
  key: 'menu:logs',
  label: '操作日志',
  desc: '库存、销售、资料与账号权限操作记录',
  actions: []
}

/** 权限树：按侧边栏层级分组，分组下是菜单栏权限与操作权限 */
export const permissionMenuSections: PermissionMenuSection[] = [
  {
    key: 'workbench',
    menus: [workbenchMenu]
  },
  {
    key: 'stock',
    label: '库存中心',
    desc: '可出售库存与个人库存',
    menus: [inventoryMenu, collectionMenu]
  },
  {
    key: 'catalog',
    label: '商品中心',
    desc: '周边档案与基础资料',
    menus: [merchMenu, masterDataMenu]
  },
  {
    key: 'sales',
    menus: [salesMenu]
  },
  {
    key: 'system',
    label: '系统管理',
    desc: '账号、角色与操作日志',
    menus: [usersMenu, rolesMenu, logsMenu]
  }
]

export const permissionMenuNodes: PermissionMenuNode[] = permissionMenuSections.flatMap(
  (section) => section.menus
)

export const menuPermissionItems = permissionMenuNodes.map((node) => ({
  key: node.key,
  label: node.label,
  desc: node.desc
}))

export const allMenuPermissionKeys = permissionMenuNodes.map((node) => node.key)

export const menuLabelMap: Record<string, string> = Object.fromEntries(
  permissionMenuNodes.map((node) => [node.key, node.label])
)

export const permissionActions = permissionMenuNodes.flatMap((node) => node.actions)

export const allPermissionKeys = permissionActions.map((action) => action.key)

export const permissionLabelMap: Record<string, string> = Object.fromEntries(
  permissionActions.map((action) => [action.key, action.label])
)

export const normalizeMenuKeys = (list: string[] = []) =>
  allMenuPermissionKeys.filter((key) => list.includes(key))

export const normalizePermissionKeys = (list: string[] = []) =>
  allPermissionKeys.filter((key) => list.includes(key))
