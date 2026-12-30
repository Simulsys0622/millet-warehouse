export interface PermissionItem {
  key: string
  label: string
  desc: string
}

export interface PermissionGroup {
  key: string
  title: string
  hint: string
  items: PermissionItem[]
}

export const permissionGroups: PermissionGroup[] = [
  {
    key: 'merch',
    title: '周边与库存',
    hint: '商品档案、库存与销售操作',
    items: [
      { key: 'merch:add', label: '新增周边', desc: '新增周边档案与上传商品图' },
      { key: 'merch:edit', label: '编辑与销售', desc: '编辑周边、入库、售出和撤销销售' },
      { key: 'merch:delete', label: '删除周边', desc: '删除周边档案' }
    ]
  },
  {
    key: 'master-data',
    title: '资料管理',
    hint: '系列 / 品类 / 角色字典',
    items: [
      { key: 'master-data:add', label: '新增资料', desc: '新增系列、品类与角色' },
      { key: 'master-data:edit', label: '编辑与排序', desc: '修改名称、排序与资料信息' },
      { key: 'master-data:delete', label: '删除资料', desc: '删除未使用的资料项' }
    ]
  }
]

export const allPermissionKeys = permissionGroups.flatMap((group) =>
  group.items.map((item) => item.key)
)

export const permissionLabelMap: Record<string, string> = Object.fromEntries(
  permissionGroups.flatMap((group) => group.items.map((item) => [item.key, item.label]))
)

export const normalizePermissionKeys = (list: string[] = []) =>
  allPermissionKeys.filter((key) => list.includes(key))
