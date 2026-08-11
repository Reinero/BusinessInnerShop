# 员工内购系统

基于飞书妙搭 full_stack 模板开发的员工内购应用。系统自动读取妙搭登录身份，员工只需选择商品和数量即可提交；库存由 PostgreSQL 单语句触发器完成整单验库、FEFO 批次分配、原子预留与流水记录。

## 核心能力

- 妙搭身份识别，员工订单按 `buyer_id` 行级隔离。
- 平台真实角色 `purchase_ops_admin` 控制运营台与运营 API。
- 相同员工与幂等键只生成一个订单，不同请求体复用幂等键会被拒绝。
- 下单时整单验库，任一商品不足则整单回滚，不产生部分扣减。
- 批次按有效期、生产日期、批次 ID 顺序执行 FEFO。
- 取消订单将全部 ACTIVE 预留一次性转为 RELEASED 并回补可用库存。
- 下单后 30 分钟内未填写收货信息，订单自动取消并原子恢复库存；取消命令幂等键与数据库行锁保证多实例只释放一次。
- 完成订单将预留库存转为已售，库存流水不可变。
- 下单前付款截图必填，附件元数据与订单创建处于同一事务。
- 每位员工拥有独立地址簿，相同地址按指纹去重并可一键复用。
- 运营台支持供货 Excel 冲突预览、商品增改下架和付款附件导出。

## 一致性边界

```mermaid
flowchart LR
  A[员工提交购物车] --> B[写入下单命令]
  B --> C{数据库触发器}
  C --> D[锁定涉及批次]
  D --> E{整单库存充足}
  E -- 否 --> F[整条语句回滚]
  E -- 是 --> G[创建订单与明细]
  G --> H[FEFO 分配批次]
  H --> I[可用转预留]
  I --> J[写入库存流水]
```

应用事务负责把付款附件元数据与下单命令一并提交；跨表库存变化仍全部由命令插入触发器在 PostgreSQL 原子边界内完成。应用不维护第二套角色，也不在内存中维护库存锁。

## 数据导入

- 原始文件：`inventory-source.xlsx`
- 生成器：`node scripts/generate-inventory-seed.js`
- 数据结构迁移：`migrations/001_inventory_order_schema.sql`
- 商品与批次种子：`migrations/002_inventory_seed.sql`
- 收货信息与管理员能力：`migrations/003_shipping_admin_export.sql`
- 供货导入、付款附件、管理员资料与个人地址簿：`migrations/004_operations_supply_attachments.sql`
- 历史订单地址去重归档：`migrations/005_shipping_address_backfill.sql`
- 基线：111 个 SKU、158 个批次、48,226 件库存。

## 本地开发

```bash
npm install
lark-cli apps +env-pull --app-id app_17bff1gtapr --project-path . --as user
npm run gen:db-schema
npm run dev
```

Windows 可运行 `node scripts/dev-windows.js`，它会加载 `.env.local` 并直接启动 NestJS 与 Vite，避免 Bash 入口差异。

## 质量与验收

```bash
npm run type:check
npm run eslint
npm run stylelint
node test/concurrency/e2e-concurrency.js
```

并发验收覆盖：10 路相同幂等请求、10 次重复取消、10 路争抢 2 件库存、多商品整单失败回滚以及测试后库存守恒。

完整项目、架构、技术和人工验收说明见 [`docs`](./docs)。
