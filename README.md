# Millet Warehouse

二次元周边库存管理系统 · Vue 3 + TypeScript + Element Plus + Fastify + SQLite

![库存管理页面](./docs/images/inventory.png)

## 简介

Millet Warehouse 是一个面向**二次元周边小仓库**的轻量库存管理工具。第一阶段聚焦「库存管理」：把每一件周边（吧唧、工卡、亚克力立牌、亚克力摆件、套组等）的 SKU、IP、系列、角色、售价、库存与销售状态管理清楚，并对已售罄的商品给出补货提醒。

项目采用前后端分离架构：

- **前端**：本仓库，基于 [Art Design Pro](https://github.com/Daymychen/art-design-pro) 3.0.2 模板改造，当前菜单有「库存管理」「周边管理」「资料管理」三个页面
- **后端**：独立仓库 `millet-warehouse-server`（Fastify + TypeScript + SQLite），通过 `/api/*` 提供 JSON 接口

## 当前功能

- **库存台账**：列表使用模板的 `ArtTable` 展示商品、IP / 角色、品类、售价、库存与销售状态，分页由 `ArtTable` 统一接管；新增/编辑周边时使用 Element Plus 的 `ElUpload` 从本地选择图片上传（JPG/PNG/WebP/GIF，最大 5MB）作为列表封面，不填或加载失败时显示品类默认图标
- **周边管理**：独立的周边档案页面，使用卡片网格展示图片、名称、SKU、IP / 角色、品类、系列、售价、库存和售卖状态；支持关键词/IP/品类/系列/销售状态筛选，支持新增、编辑、删除周边；周边档案全账号共享，卡片里的库存数量按当前账号显示
- **周边分页**：周边管理的筛选和分页由后端 `/api/merch` 处理，只返回当前页数据；库存管理所需的快速入库 / 售罄统计仍通过 `/api/merch/all` 取全量档案
- **库存分页**：库存管理列表的筛选和分页由后端 `/api/inventory` 处理，只返回当前页数据，并同时返回库存汇总；不再把当前账号全部库存拉到前端再筛选切片
- **IP / 作品维度**：独立的 `ips` 字典表（默认「鸣潮」「明日方舟」），商品通过 `ip_id` 外键关联；可按 IP 筛选，新增商品时输入新 IP 会自动建档
- **搜索与筛选**：按商品名称 / SKU / IP / 角色搜索（名称含系列），按 IP、品类、系列、库存状态筛选
- **商品管理**：新增、编辑、删除；新增时不用填 SKU，由后端自动生成 SKU；删除二次确认
- **名称自动生成**：新增/编辑表单不再填写商品名称；有系列时按「系列 · 品类 · 角色」生成（如 `深空映像 · 吧唧 · 千咲`），没有系列时按「品类 · 角色」生成（如 `工卡 · 千咲`）
- **快速入库**：点击「快速入库」，在带图片和名称的周边卡片列表里选一款，填入数量即可累加库存；完整的「新增周边」表单只在建立或编辑周边档案时使用
- **资料管理**：独立页面维护品类、系列、角色三本字典；支持新增、编辑、删除，改动后库存页的筛选和表单会同步更新；被商品引用的条目不能删除
- **账号注册**：登录页可进入注册页，填写用户名、账号、密码、确认密码并同意协议后创建普通用户账号（`R_USER`），登录后右上角显示用户名
- **按钮权限**：管理员 / 超级管理员拥有 `merch:add`、`merch:edit`、`merch:delete`、`master-data:add`、`master-data:edit`、`master-data:delete` 六个权限；普通账号（`R_USER`）看不到周边管理 / 库存管理的新增与编辑、周边管理的删除、资料管理的新增 / 编辑 / 删除按钮，直接调用对应接口也会返回 403。快速入库、移除当前账号库存不受这六项权限限制
- **库存概览**：在库商品款数、库存总件数、库存货值、售罄商品数
- **售罄提醒**：在售商品库存为 0 标为「已售罄」，停售商品不参与预警
- **账号库存隔离**：周边档案（图片、IP/角色、品类、系列、售价、状态）全账号共享；库存数量按账号分别保存，快捷入库只增加当前账号自己的库存。品类 / 系列 / 角色字典也全账号共享
- **两套列表数据**：库存管理使用当前账号的库存列表（只包含自己有库存的周边）；周边管理使用全账号共享的周边档案列表；库存为 0 的档案可在「周边管理」查看，并通过「快速入库」补充库存
- **页面请求**：业务页面不做 keep-alive 缓存，每次切换到页面都会重新请求自己的库存 / 周边档案列表；公共字典合并为 `/api/reference-data` 一个请求，每次进入页面重新拉取。资料管理的商品数由该接口直接返回，不再额外请求 `/api/merch`
- **删除语义**：库存列表里的「移除」只清空当前账号自己的这份库存，周边档案仍然保留；删除周边档案只能在「周边管理」里操作，删除后所有账号都会失去这份档案和对应库存
- **前后端分离**：登录与库存数据都来自后端 API，数据保存在服务器 SQLite 中
- **响应式布局**：适配桌面与手机宽度，手机端表格可横向滚动、表单单列显示

> 当前版本库存数量可以在编辑弹窗中直接修改；后续接入「出入库登记」后，库存将只由出入库流水变更。

## 技术栈

| 类别 | 使用 |
| --- | --- |
| 前端 | Vue 3.5 + TypeScript + Vite 7 + Pinia + Vue Router 4 |
| UI | Element Plus 2.11 + Tailwind CSS 4 + Iconify |
| 后端 | Fastify 5 + TypeScript + Drizzle ORM + Zod + JWT |
| 数据库 | SQLite（WAL 模式）+ ips / categories / characters / series / inventory_items 等 7 张表 |
| 基础模板 | Art Design Pro 3.0.2 |

## 快速开始

环境要求：Node.js ≥ 20.19.0，pnpm ≥ 8.8.0。

**1. 先启动后端**（默认端口 8000）：

```bash
cd ../millet-warehouse-server
pnpm install
# 复制 .env.example 为 .env，并修改 JWT_SECRET
pnpm dev
```

首次启动会自动创建 `data/millet-warehouse.db`、建表并写入 23 条示例库存。

**2. 再启动前端**（默认端口 3006）：

```bash
pnpm install
pnpm dev
```

打开 <http://localhost:3006>。

**演示账号**（全新初始化的数据库）：`Super` / `123456`（星野店长）、`Admin` / `123456`、`User` / `123456`。登录页只保留账号、密码输入框，不预填账号密码，也不提供演示账号下拉，已移除滑块验证；登录后默认进入「库存管理」。没有账号时可以直接去注册页注册普通账号。

开发环境通过 Vite 代理转发接口：`.env.development` 中 `VITE_API_PROXY_URL = http://127.0.0.1:8000`。

生产环境：`.env.production` 中 `VITE_API_URL = /`，由 Nginx 把 `/api` 反向代理到后端，详见后端仓库 README。

## 库存状态规则

| 销售状态 | 库存条件 | 库存状态             |
| -------- | -------- | -------------------- |
| 在售     | 库存 > 0 | 库存正常             |
| 在售     | 库存 = 0 | 已售罄               |
| 已停售   | 任意     | 已停售（不参与预警） |

顶部「售罄商品」数量 = 在售且库存为 0 的款数。

## 数据说明

- 业务数据全部保存在后端 SQLite 数据库（`millet-warehouse-server/data/millet-warehouse.db`）。
- `inventory_items` 是**全账号共享的周边档案**；每个账号的库存数量保存在 `inventory_stocks` 的独立记录里。原有库存数量已归到管理员账号，其他账号看到同一份周边档案但库存数量为 0，可各自快速入库。
- 首次启动后端会写入 23 条《鸣潮》示例周边，品类为：吧唧、亚克力立牌、亚克力摆件、工卡、套组；系列为：头像双闪、鎏金浮影、深空映像。默认字典只在全新数据库首次启动时写入，重启不会补回已经删除的品类 / 系列 / 角色。
- IP 字典 `ips` 默认包含「鸣潮」「明日方舟」；在商品表单的「所属 IP」中输入新名称保存后，后端会自动新增 IP 记录。
- `characters` 角色字典已补齐《鸣潮》1.0–4.0 共 63 个实装角色（含漂泊者四种属性形态，`version` 记录实装版本）。
- 商品图片属于业务文件：在「新增周边 / 编辑周边」弹窗里点击「选择本地图片」上传，后端保存到 `uploads/merch/`（文件名自动生成），并返回 `/api/uploads/merch/<文件名>`；前端仓库只负责显示，不在 `public/` 里放商品图片。
- 前端的登录态 / 主题设置仍由模板的 Pinia 持久化插件存在浏览器 `localStorage`，业务数据不存浏览器。

## 接口

| 方法   | 地址                  | 说明                                                     |
| ------ | --------------------- | -------------------------------------------------------- |
| POST   | `/api/auth/login`     | 登录，返回 `token`、`refreshToken`                       |
| POST   | `/api/auth/register`  | 注册普通账号（默认 `R_USER`，账号不区分大小写查重）      |
| GET    | `/api/user/info`      | 当前用户信息（含 `roles`）                               |
| GET    | `/api/ips`            | IP / 作品字典（筛选、表单下拉）                          |
| GET    | `/api/categories`     | 品类列表（吧唧 / 亚克力立牌 / 亚克力摆件 / 工卡 / 套组） |
| GET    | `/api/series`         | 系列 / 联动列表                                          |
| GET    | `/api/characters`     | 角色字典（含 version、sortOrder）                        |
| POST   | `/api/categories`     | 新增品类                                                 |
| PUT    | `/api/categories/:id` | 编辑品类                                                 |
| DELETE | `/api/categories/:id` | 删除品类（被商品引用时拒绝）                             |
| POST   | `/api/series`         | 新增系列                                                 |
| PUT    | `/api/series/:id`     | 编辑系列                                                 |
| DELETE | `/api/series/:id`     | 删除系列（被商品引用时拒绝）                             |
| POST   | `/api/characters`     | 新增角色                                                 |
| PUT    | `/api/characters/:id` | 编辑角色                                                 |
| DELETE | `/api/characters/:id` | 删除角色（被商品引用时拒绝）                             |
| GET    | `/api/inventory`      | 库存列表                                                 |
| POST   | `/api/inventory`      | 新增商品                                                 |
| PUT    | `/api/inventory/:id`  | 修改商品                                                 |
| DELETE | `/api/inventory/:id`  | 删除商品                                                 |

## 目录结构

```text
src/
├─ api/
│  ├─ auth.ts                         # 登录 / 用户信息接口
│  └─ inventory.ts                    # 库存 CRUD 接口
├─ config/inventory.ts                # 品类等常量
├─ types/inventory.ts                 # 商品类型、库存状态类型
├─ utils/inventory.ts                 # 金额 / 数量 / 时间格式化
├─ store/modules/inventory.ts         # 库存 Pinia store：调用 API 获取/更新列表 + 预警 getter
├─ views/inventory/
│  ├─ index.vue                       # 库存管理页面（概览、筛选、表格、分页）
│  └─ modules/
│     └─ inventory-dialog.vue         # 新增 / 编辑商品弹窗
├─ router/modules/inventory.ts        # 「库存管理」顶层菜单路由
└─ router/modules/index.ts            # 当前只注册 inventoryRoutes
```

## 后续计划

- [x] 前后端分离：Fastify + SQLite 后端、JWT 登录
- [ ] 入库登记 / 出库登记 + 库存流水（库存只由流水变更）
- [ ] 工作台（KPI、出入库趋势、低库存榜单）
- [ ] 库存盘点
- [ ] 操作日志、导入导出
- [ ] 修改默认密码、生产环境配置与备份脚本

## 来源与协议

本项目基于 [Art Design Pro](https://github.com/Daymychen/art-design-pro)（MIT License）改造，沿用其布局与主题系统。原模板版权归原作者所有，详见仓库中的 [LICENSE](./LICENSE)。
