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

/** 权限树：顶层是菜单栏，菜单下是操作权限 */
export const permissionMenuNodes: PermissionMenuNode[] = [
  {
    key: 'menu:workbench',
    label: '工作台',
    desc: '库存与收入概览、收入趋势',
    actions: []
  },
  {
    key: 'menu:inventory',
    label: '库存管理',
    desc: '库存列表、快速入库与售出',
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
  },
  {
    key: 'menu:merch',
    label: '周边管理',
    desc: '周边档案与商品图片维护',
    actions: [
      { key: 'merch:add', label: '新增周边', desc: '新增周边档案与上传商品图' },
      { key: 'merch:edit', label: '编辑周边', desc: '修改周边档案信息与商品图' },
      { key: 'merch:delete', label: '删除周边', desc: '删除周边档案' }
    ]
  },
  {
    key: 'menu:sales',
    label: '销售记录',
    desc: '售出明细与撤销销售',
    actions: [{ key: 'sales:edit', label: '记录与撤销售出', desc: '记录售出、撤销售出记录' }]
  },
  {
    key: 'menu:master-data',
    label: '资料管理',
    desc: '系列 / 品类 / 角色字典',
    actions: [
      { key: 'master-data:add', label: '新增资料', desc: '新增系列、品类与角色' },
      { key: 'master-data:edit', label: '编辑与排序', desc: '修改名称、排序与资料信息' },
      { key: 'master-data:delete', label: '删除资料', desc: '删除未使用的资料项' }
    ]
  },
  {
    key: 'menu:users',
    label: '用户管理',
    desc: '账号列表、新增账号与角色分配',
    actions: []
  },
  {
    key: 'menu:roles',
    label: '角色管理',
    desc: '角色与菜单、操作权限配置',
    actions: []
  },
  {
    key: 'menu:logs',
    label: '操作日志',
    desc: '库存、销售、资料与账号权限操作记录',
    actions: []
  }
]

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
