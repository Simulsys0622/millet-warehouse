# Millet Warehouse

二次元周边库存管理系统 · 基于 Vue 3 + TypeScript + Element Plus

![库存管理页面](./docs/images/inventory.png)

## 简介

Millet Warehouse 是一个面向**二次元周边小仓库**的轻量库存管理工具。第一阶段只聚焦「库存管理」：把每一件周边（吧唧、立牌、挂件、色纸、毛绒、手办、卡牌、文具等）的 SKU、IP、角色、规格、售价、库存、库位与安全库存管理清楚，并对库存偏低、已售罄的商品给出补货提醒。

项目基于 [Art Design Pro](https://github.com/Daymychen/art-design-pro) 3.0.2 模板改造，保留了它的布局、主题与 Element Plus 组件体系；当前菜单只注册了「库存管理」一个页面，模板的示例路由未启用。

## 当前功能

- **库存台账**：列表展示商品、IP / 角色、品类、规格、售价、库存、库位与销售状态
- **搜索与筛选**：按商品名称 / SKU / IP / 角色搜索，按品类、库存状态筛选
- **商品管理**：新增、编辑、删除；SKU 唯一校验；删除二次确认
- **库存概览**：在库商品款数、库存总件数、库存货值、补货预警数
- **库存预警**：在售商品库存 ≤ 安全库存为「库存偏低」，库存为 0 为「已售罄」，停售商品不预警
- **本地持久化**：数据保存在浏览器 `localStorage`，刷新不丢；内置 23 条二次元周边示例数据
- **重置示例数据**：一键恢复初始演示数据
- **响应式布局**：适配桌面与手机宽度，手机端表格可横向滚动、表单单列显示

> 当前版本库存数量可以在编辑弹窗中直接修改；后续接入「出入库登记」后，库存将只由出入库流水变更。

## 技术栈

| 类别     | 使用                                             |
| -------- | ------------------------------------------------ |
| 框架     | Vue 3.5 + TypeScript + Vite 7                    |
| 状态管理 | Pinia（持久化插件：pinia-plugin-persistedstate） |
| 路由     | Vue Router 4                                     |
| UI       | Element Plus 2.11 + Tailwind CSS 4               |
| 图标     | Iconify（Remix Icon）                            |
| 基础模板 | Art Design Pro 3.0.2                             |

## 快速开始

环境要求：Node.js ≥ 20.19.0，pnpm ≥ 8.8.0。

```bash
# 安装依赖
pnpm install

# 启动开发环境（默认端口 3006）
pnpm dev

# 生产构建
pnpm build

# 预览生产构建
pnpm serve
```

打开 <http://localhost:3006>。

**演示账号**：`Super` / `123456`，登录时按住滑块拖到最右侧完成验证，登录后默认进入「库存管理」。

> 说明：登录与用户信息目前沿用模板的 Apifox 在线 Mock 接口（见 `.env.development` 中的 `VITE_API_PROXY_URL`），首次登录需要联网。后续接入真实后端或改为本地校验时可替换 `src/api/auth.ts`。

## 预警规则

| 销售状态 | 库存条件            | 库存状态             |
| -------- | ------------------- | -------------------- |
| 在售     | 库存 > 安全库存     | 库存正常             |
| 在售     | 0 < 库存 ≤ 安全库存 | 库存偏低             |
| 在售     | 库存 = 0            | 已售罄               |
| 已停售   | 任意                | 已停售（不参与预警） |

顶部「补货预警」数量 = 库存偏低款数 + 已售罄款数。

## 数据说明

- 首次打开页面会载入 23 条示例周边：吧唧、亚克力立牌、亚克力挂件、色纸、毛绒玩偶、手办模型、收藏卡牌、文具周边。
- 所有修改都会保存在当前浏览器的 `localStorage` 中（库存 store 名：`milletInventory`），不会上传到服务器。
- 页面右上角「重置示例数据」可恢复初始数据。
- 当前库位为内置的 8 个库位编码（`A-01` ~ `H-01`），后续会拆成独立的「库位管理」数据。

## 目录结构

```text
src/
├─ config/inventory.ts               # 品类、库位、IP 建议、预警规则等常量
├─ types/inventory.ts                # 商品类型、库存状态类型
├─ utils/inventory.ts                # 金额 / 数量 / 时间格式化
├─ store/modules/inventory.ts        # 库存 Pinia store：种子数据、增删改、预警 getter、持久化
├─ views/inventory/
│  ├─ index.vue                      # 库存管理页面（概览、筛选、表格、分页）
│  └─ modules/
│     └─ inventory-dialog.vue        # 新增 / 编辑商品弹窗
├─ router/modules/inventory.ts       # 「库存管理」顶层菜单路由
└─ router/modules/index.ts           # 当前只注册 inventoryRoutes
```

## 后续计划

- [ ] 入库登记 / 出库登记 + 库存流水（库存只由流水变更）
- [ ] 库位管理（容量、占用率、增删改查）
- [ ] 工作台（KPI、出入库趋势、低库存榜单）
- [ ] 库存盘点、库位调拨
- [ ] 操作日志、导入导出
- [ ] 登录本地化 / 接入真实后端

## 来源与协议

本项目基于 [Art Design Pro](https://github.com/Daymychen/art-design-pro)（MIT License）改造，沿用其布局与主题系统。原模板版权归原作者所有，详见仓库中的 [LICENSE](./LICENSE)。
