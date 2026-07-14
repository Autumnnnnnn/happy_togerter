# 开心约搭子 - 数据库表结构文档

## 目录

1. [数据库修改规定](#1-数据库修改规定)
2. [表结构详情](#2-表结构详情)
   - [users 表](#users-表)
   - [profiles 表](#profiles-表)
   - [invite_codes 表](#invite_codes-表)
   - [invite_records 表](#invite_records-表)
   - [activities 表](#activities-表)
   - [activity_joins 表](#activity_joins-表)
   - [orders 表](#orders-表)
   - [payments 表](#payments-表)
   - [wallets 表](#wallets-表)
   - [wallet_transactions 表](#wallet_transactions-表)
   - [audit_logs 表](#audit_logs-表)
   - [reports 表](#reports-表)
   - [notifications 表](#notifications-表)
   - [favorites 表](#favorites-表)
3. [枚举类型](#3-枚举类型)
4. [索引说明](#4-索引说明)
5. [表关系图](#5-表关系图)

---

## 1. 数据库修改规定

### 1.1 修改原则

> **重要**：数据库结构的修改必须遵循以下原则，确保数据安全和系统稳定性。

| 规定编号 | 规定内容 |
|----------|----------|
| **R1** | 尽量不对已有字段进行修改或删除，优先采用添加新字段的方式扩展功能 |
| **R2** | 添加字段时需考虑表性能，合理设置索引，避免过度索引影响写入性能 |
| **R3** | 修改字段后必须全局检查引用，包括后端（DTO、Service、Controller）和前端（API 调用、数据绑定） |
| **R4** | 修改完成后必须进行测试验证，确保功能正常且无数据异常 |
| **R5** | 添加或修改字段后必须同步更新本文档及相关技术文档 |
| **R6** | 数据库迁移必须使用 Prisma Migrate，禁止手动执行 SQL 修改表结构 |
| **R7** | 删除字段前必须确认无任何代码引用，并做好数据备份 |
| **R8** | 涉及金额的字段必须使用 Decimal 类型，禁止使用 Float/Double |

### 1.2 修改流程

```
需求分析 → 设计变更 → 编写迁移文件 → 更新本文档 → 代码适配 → 测试验证 → 部署上线
```

### 1.3 全局检查清单

修改数据库后，需检查以下文件：

**后端检查**：
- `backend/prisma/schema.prisma` - 数据模型定义
- `backend/src/**/*.service.ts` - 业务逻辑服务
- `backend/src/**/*.controller.ts` - API 控制器
- `backend/src/**/dto/*.ts` - 数据传输对象
- `backend/README.md` - API 文档

**前端检查**：
- `frontend/miniprogram/utils/api.js` - API 请求封装
- `frontend/miniprogram/pages/**/*.js` - 页面逻辑
- `frontend/miniprogram/pages/**/*.wxml` - 页面数据绑定
- `frontend/README.md` - 前端文档

**文档检查**：
- `DATABASE_SCHEMA.md` - 本文件（必须更新）
- `PRODUCT_FEATURES.md` - 产品功能文档（如有相关功能描述）
- `README.md` - 根目录文档（版本更新记录）

---

## 2. 表结构详情

### users 表

**表名**：`users`

**说明**：用户信息表，存储平台所有用户的基础信息。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 用户唯一标识 |
| `openid` | String | UNIQUE, NULLABLE | - | 微信 openid |
| `unionid` | String | UNIQUE, NULLABLE | - | 微信 unionid |
| `phone` | String | UNIQUE, NULLABLE | - | 手机号 |
| `email` | String | UNIQUE, NULLABLE | - | 邮箱地址 |
| `passwordHash` | String | NULLABLE | - | 密码哈希值（bcrypt） |
| `mpSessionKey` | String | NULLABLE | - | 微信小程序 session_key |
| `role` | UserRole | NOT NULL | USER | 用户角色 |
| `realNameStatus` | RealNameStatus | NOT NULL | UNVERIFIED | 实名认证状态 |
| `isGuest` | Boolean | NOT NULL | false | 是否游客用户 |
| `guestId` | String | UNIQUE, NULLABLE | - | 游客标识 |
| `invitedById` | String | NULLABLE | - | 邀请人 ID |
| `inviteCode` | String | UNIQUE, NULLABLE | - | 用户生成的邀请码 |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |
| `updatedAt` | DateTime | NOT NULL | auto | 更新时间 |
| `lastLoginAt` | DateTime | NULLABLE | - | 最后登录时间 |

**索引**：
- `idx_users_openid` - openid 索引
- `idx_users_phone` - phone 索引
- `idx_users_email` - email 索引
- `idx_users_inviteCode` - inviteCode 索引
- `idx_users_createdAt` - createdAt 索引

---

### profiles 表

**表名**：`profiles`

**说明**：用户资料表，存储用户扩展信息，与 users 表一对一关联。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 资料唯一标识 |
| `userId` | String | UNIQUE, NOT NULL | - | 关联用户 ID |
| `nickname` | String | NULLABLE | - | 用户昵称 |
| `avatar` | String | NULLABLE | - | 头像 URL |
| `bio` | String | NULLABLE | - | 个人简介 |
| `gender` | Gender | NULLABLE | - | 性别 |
| `birthDate` | DateTime | NULLABLE | - | 出生日期 |
| `tags` | String[] | NOT NULL | - | 兴趣标签数组 |

**关联**：
- `userId` → `users.id` (ON DELETE CASCADE)

---

### invite_codes 表

**表名**：`invite_codes`

**说明**：邀请码表，存储系统生成的邀请码信息。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 邀请码唯一标识 |
| `code` | String | UNIQUE, NOT NULL | - | 邀请码字符串 |
| `maxUses` | Int | NOT NULL | 1 | 最大使用次数 |
| `usedCount` | Int | NOT NULL | 0 | 已使用次数 |
| `isActive` | Boolean | NOT NULL | true | 是否有效 |
| `expiresAt` | DateTime | NULLABLE | - | 过期时间 |
| `createdBy` | String | NULLABLE | - | 创建人 ID |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |

---

### invite_records 表

**表名**：`invite_records`

**说明**：邀请记录表，记录邀请码的使用情况。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 记录唯一标识 |
| `inviteCodeId` | String | NOT NULL | - | 关联邀请码 ID |
| `inviterId` | String | NOT NULL | - | 邀请人 ID |
| `inviteeId` | String | UNIQUE, NOT NULL | - | 被邀请人 ID |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |

**关联**：
- `inviteCodeId` → `invite_codes.id`
- `inviterId` → `users.id`

---

### activities 表

**表名**：`activities`

**说明**：活动表，存储用户发布的组局活动信息。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 活动唯一标识 |
| `creatorId` | String | NOT NULL | - | 发起人 ID |
| `type` | String | NOT NULL | - | 活动类型（FOOD/SPORT/GAME/TRAVEL/MOVIE/STUDY） |
| `title` | String | NOT NULL | - | 活动标题 |
| `description` | String | NULLABLE | - | 活动描述 |
| `startTime` | DateTime | NOT NULL | - | 开始时间 |
| `endTime` | DateTime | NULLABLE | - | 结束时间 |
| `address` | String | NOT NULL | - | 地址文本 |
| `latitude` | Float | NOT NULL | - | 纬度 |
| `longitude` | Float | NOT NULL | - | 经度 |
| `location` | geography(Point, 4326) | NOT NULL | - | PostGIS 地理位置点 |
| `maxPeople` | Int | NOT NULL | - | 人数上限 |
| `currentPeople` | Int | NOT NULL | 0 | 当前人数 |
| `prepayAmount` | Decimal | NOT NULL | 0 | 预付款金额 |
| `refundRule` | String | NULLABLE | - | 退款规则 |
| `cancelHoursBefore` | Int | NOT NULL | 2 | 活动开始前可取消小时数（0表示不可取消） |
| `rules` | String | NULLABLE | - | 活动规则文档 |
| `disclaimer` | String | NULLABLE | - | 免责声明 |
| `notes` | String | NULLABLE | - | 注意事项 |
| `cover` | String | NULLABLE | - | 封面图片URL |
| `status` | ActivityStatus | NOT NULL | OPEN | 活动状态 |
| `tags` | String[] | NOT NULL | - | 标签数组 |
| `merchantId` | String | NULLABLE | - | 商家 ID（预留） |
| `score` | Float | NOT NULL | 0 | 评分（预留） |
| `commissionRate` | Decimal | NOT NULL | 0 | 佣金比例（预留） |
| `viewCount` | Int | NOT NULL | 0 | 浏览次数 |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |
| `updatedAt` | DateTime | NOT NULL | auto | 更新时间 |

**索引**：
- `idx_activities_status_createdAt` - status + createdAt 复合索引
- `idx_activities_location` - location 地理索引（PostGIS）
- `idx_activities_type_status` - type + status 复合索引

**关联**：
- `creatorId` → `users.id`

---

### activity_joins 表

**表名**：`activity_joins`

**说明**：活动报名关系表，记录用户参与活动的关系。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 报名唯一标识 |
| `activityId` | String | NOT NULL | - | 关联活动 ID |
| `userId` | String | NOT NULL | - | 关联用户 ID |
| `status` | JoinStatus | NOT NULL | PENDING | 报名状态 |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |
| `updatedAt` | DateTime | NOT NULL | auto | 更新时间 |

**唯一约束**：
- `(activityId, userId)` - 同一用户不能重复报名同一活动

**关联**：
- `activityId` → `activities.id` (ON DELETE CASCADE)
- `userId` → `users.id` (ON DELETE CASCADE)

---

### orders 表

**表名**：`orders`

**说明**：订单表，存储活动报名的订单信息。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 订单唯一标识 |
| `orderNo` | String | UNIQUE, NOT NULL | - | 订单编号 |
| `userId` | String | NOT NULL | - | 用户 ID |
| `activityId` | String | NOT NULL | - | 活动 ID |
| `amount` | Decimal | NOT NULL | - | 订单金额 |
| `status` | OrderStatus | NOT NULL | PENDING | 订单状态 |
| `paidAt` | DateTime | NULLABLE | - | 支付时间 |
| `refundedAt` | DateTime | NULLABLE | - | 退款时间 |
| `refundAmount` | Decimal | NULLABLE | - | 退款金额 |
| `cancelReason` | String | NULLABLE | - | 取消原因 |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |
| `updatedAt` | DateTime | NOT NULL | auto | 更新时间 |

**索引**：
- `idx_orders_userId_status` - userId + status 复合索引
- `idx_orders_activityId_status` - activityId + status 复合索引

**关联**：
- `userId` → `users.id`
- `activityId` → `activities.id`

---

### payments 表

**表名**：`payments`

**说明**：支付记录表，存储订单的支付信息。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 支付唯一标识 |
| `orderId` | String | NOT NULL | - | 关联订单 ID |
| `channel` | PaymentChannel | NOT NULL | - | 支付渠道 |
| `channelTradeNo` | String | NULLABLE | - | 渠道交易号 |
| `amount` | Decimal | NOT NULL | - | 支付金额 |
| `status` | PaymentStatus | NOT NULL | PENDING | 支付状态 |
| `paidAt` | DateTime | NULLABLE | - | 支付成功时间 |
| `rawResponse` | Json | NULLABLE | - | 支付渠道原始响应 |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |
| `updatedAt` | DateTime | NOT NULL | auto | 更新时间 |

**索引**：
- `idx_payments_orderId` - orderId 索引
- `idx_payments_channelTradeNo` - channelTradeNo 索引

**关联**：
- `orderId` → `orders.id` (ON DELETE CASCADE)

---

### wallets 表

**表名**：`wallets`

**说明**：钱包表，存储用户的钱包余额信息。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 钱包唯一标识 |
| `userId` | String | UNIQUE, NOT NULL | - | 用户 ID |
| `balance` | Decimal | NOT NULL | 0 | 可用余额 |
| `frozen` | Decimal | NOT NULL | 0 | 冻结金额 |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |
| `updatedAt` | DateTime | NOT NULL | auto | 更新时间 |

**关联**：
- `userId` → `users.id` (ON DELETE CASCADE)

---

### wallet_transactions 表

**表名**：`wallet_transactions`

**说明**：钱包流水表，记录钱包的所有交易记录。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 流水唯一标识 |
| `walletId` | String | NOT NULL | - | 关联钱包 ID |
| `userId` | String | NOT NULL | - | 用户 ID |
| `type` | TransactionType | NOT NULL | - | 交易类型 |
| `amount` | Decimal | NOT NULL | - | 交易金额 |
| `balance` | Decimal | NOT NULL | - | 交易后的余额 |
| `referenceId` | String | NULLABLE | - | 关联业务 ID（如订单号） |
| `remark` | String | NULLABLE | - | 交易备注 |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |

**索引**：
- `idx_wallet_transactions_walletId_createdAt` - walletId + createdAt 复合索引
- `idx_wallet_transactions_userId_type` - userId + type 复合索引

**关联**：
- `walletId` → `wallets.id` (ON DELETE CASCADE)
- `userId` → `users.id` (ON DELETE CASCADE)

---

### audit_logs 表

**表名**：`audit_logs`

**说明**：审计日志表，记录系统操作日志。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 日志唯一标识 |
| `userId` | String | NULLABLE | - | 操作人 ID |
| `action` | String | NOT NULL | - | 操作类型 |
| `targetType` | String | NOT NULL | - | 目标类型 |
| `targetId` | String | NOT NULL | - | 目标 ID |
| `detail` | Json | NULLABLE | - | 操作详情 |
| `ip` | String | NULLABLE | - | 操作 IP |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |

**索引**：
- `idx_audit_logs_targetType_targetId` - targetType + targetId 复合索引
- `idx_audit_logs_createdAt` - createdAt 索引

**关联**：
- `userId` → `users.id`

---

### reports 表

**表名**：`reports`

**说明**：举报表，记录用户对活动的举报信息。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 举报唯一标识 |
| `reporterId` | String | NOT NULL | - | 举报人 ID |
| `activityId` | String | NOT NULL | - | 举报活动 ID |
| `reason` | String | NOT NULL | - | 举报原因 |
| `description` | String | NULLABLE | - | 举报描述 |
| `status` | ReportStatus | NOT NULL | PENDING | 处理状态 |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |
| `updatedAt` | DateTime | NOT NULL | auto | 更新时间 |

**索引**：
- `idx_reports_activityId_status` - activityId + status 复合索引

**关联**：
- `reporterId` → `users.id`
- `activityId` → `activities.id` (ON DELETE CASCADE)

---

### notifications 表

**表名**：`notifications`

**说明**：通知表，存储系统发送给用户的通知消息。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 通知唯一标识 |
| `userId` | String | NOT NULL | - | 用户 ID |
| `title` | String | NOT NULL | - | 通知标题 |
| `content` | String | NOT NULL | - | 通知内容 |
| `type` | String | NOT NULL | - | 通知类型 |
| `isRead` | Boolean | NOT NULL | false | 是否已读 |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |

**索引**：
- `idx_notifications_userId_isRead` - userId + isRead 复合索引

**关联**：
- `userId` → `users.id` (ON DELETE CASCADE)

---

### favorites 表

**表名**：`favorites`

**说明**：收藏表，记录用户收藏活动的关系。

| 字段名 | 类型 | 约束 | 默认值 | 说明 |
|--------|------|------|--------|------|
| `id` | String (CUID) | PRIMARY KEY | auto | 收藏唯一标识 |
| `userId` | String | NOT NULL | - | 用户 ID |
| `activityId` | String | NOT NULL | - | 活动 ID |
| `createdAt` | DateTime | NOT NULL | now() | 创建时间 |

**唯一约束**：
- `(userId, activityId)` - 同一用户不能重复收藏同一活动

**索引**：
- `idx_favorites_userId` - userId 索引

**关联**：
- `userId` → `users.id` (ON DELETE CASCADE)
- `activityId` → `activities.id` (ON DELETE CASCADE)

---

## 3. 枚举类型

### UserRole（用户角色）

| 值 | 说明 |
|----|------|
| `GUEST` | 游客用户 |
| `USER` | 普通用户 |
| `HOST` | 主理人（预留） |
| `MERCHANT` | 商家（预留） |
| `ADMIN` | 管理员 |

### RealNameStatus（实名认证状态）

| 值 | 说明 |
|----|------|
| `UNVERIFIED` | 未认证 |
| `PENDING` | 审核中 |
| `VERIFIED` | 已认证 |

### Gender（性别）

| 值 | 说明 |
|----|------|
| `MALE` | 男 |
| `FEMALE` | 女 |
| `OTHER` | 其他 |

### ActivityStatus（活动状态）

| 值 | 说明 |
|----|------|
| `DRAFT` | 草稿 |
| `OPEN` | 开放报名 |
| `FULL` | 已满员 |
| `CLOSED` | 已关闭 |
| `COMPLETED` | 已完成 |
| `CANCELLED` | 已取消 |

### JoinStatus（报名状态）

| 值 | 说明 |
|----|------|
| `PENDING` | 待审核 |
| `APPROVED` | 已通过 |
| `REJECTED` | 已拒绝 |
| `CANCELLED` | 已取消 |

### OrderStatus（订单状态）

| 值 | 说明 |
|----|------|
| `PENDING` | 待支付 |
| `PAID` | 已支付 |
| `CANCELLED` | 已取消 |
| `REFUNDED` | 已退款 |

### PaymentChannel（支付渠道）

| 值 | 说明 |
|----|------|
| `WECHAT` | 微信支付 |
| `ALIPAY` | 支付宝 |

### PaymentStatus（支付状态）

| 值 | 说明 |
|----|------|
| `PENDING` | 处理中 |
| `SUCCESS` | 成功 |
| `FAILED` | 失败 |

### TransactionType（交易类型）

| 值 | 说明 |
|----|------|
| `RECHARGE` | 充值 |
| `WITHDRAW` | 提现 |
| `INCOME` | 收入 |
| `REFUND` | 退款 |
| `FROZEN` | 冻结 |
| `UNFROZEN` | 解冻 |

### ReportStatus（举报状态）

| 值 | 说明 |
|----|------|
| `PENDING` | 待处理 |
| `PROCESSED` | 已处理 |
| `REJECTED` | 已驳回 |

---

## 4. 索引说明

### 索引汇总表

| 索引名称 | 表名 | 字段 | 类型 | 用途 |
|----------|------|------|------|------|
| `idx_users_openid` | users | openid | 普通索引 | 微信登录查询 |
| `idx_users_phone` | users | phone | 普通索引 | 手机号登录查询 |
| `idx_users_email` | users | email | 普通索引 | 邮箱登录查询 |
| `idx_users_inviteCode` | users | inviteCode | 普通索引 | 邀请码查询 |
| `idx_users_createdAt` | users | createdAt | 普通索引 | 用户注册时间排序 |
| `idx_activities_status_createdAt` | activities | status, createdAt | 复合索引 | 活动列表分页 |
| `idx_activities_location` | activities | location | 地理索引 | 附近活动查询 |
| `idx_activities_type_status` | activities | type, status | 复合索引 | 分类筛选 |
| `idx_orders_userId_status` | orders | userId, status | 复合索引 | 用户订单列表 |
| `idx_orders_activityId_status` | orders | activityId, status | 复合索引 | 活动订单统计 |
| `idx_payments_orderId` | payments | orderId | 普通索引 | 订单支付查询 |
| `idx_payments_channelTradeNo` | payments | channelTradeNo | 普通索引 | 交易号查询 |
| `idx_wallet_transactions_walletId_createdAt` | wallet_transactions | walletId, createdAt | 复合索引 | 钱包流水查询 |
| `idx_wallet_transactions_userId_type` | wallet_transactions | userId, type | 复合索引 | 用户交易统计 |
| `idx_audit_logs_targetType_targetId` | audit_logs | targetType, targetId | 复合索引 | 审计日志查询 |
| `idx_audit_logs_createdAt` | audit_logs | createdAt | 普通索引 | 日志时间排序 |
| `idx_reports_activityId_status` | reports | activityId, status | 复合索引 | 举报列表 |
| `idx_notifications_userId_isRead` | notifications | userId, isRead | 复合索引 | 用户通知列表 |
| `idx_favorites_userId` | favorites | userId | 普通索引 | 用户收藏列表查询 |

### 索引使用建议

1. **查询性能优化**：常用查询条件应建立索引，如用户登录、活动列表、订单查询等
2. **写入性能平衡**：索引过多会影响写入性能，需根据实际业务权衡
3. **复合索引顺序**：复合索引应遵循最左前缀原则，将过滤性强的字段放在前面
4. **地理索引**：使用 PostGIS 的 GIST 索引优化附近活动查询
5. **定期维护**：定期分析索引使用情况，删除未使用的冗余索引

---

## 5. 表关系图

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                               users                                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐      │
│  │ id (PK)     │──│ phone (UK)  │──│ email (UK)  │──│ openid (UK) │      │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘      │
│         │                                                                    │
│         ├─ 1:1 ──→ profiles (userId)                                       │
│         ├─ 1:N ──→ activities (creatorId)                                   │
│         ├─ 1:N ──→ activity_joins (userId)                                  │
│         ├─ 1:N ──→ orders (userId)                                         │
│         ├─ 1:N ──→ wallet_transactions (userId)                            │
│         ├─ 1:N ──→ notifications (userId)                                  │
│         ├─ 1:N ──→ reports (reporterId)                                    │
│         ├─ 1:N ──→ audit_logs (userId)                                     │
│         ├─ 1:N ──→ favorites (userId)                                      │
│         └─ 1:N ──→ invite_records (inviterId)                              │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                              activities                                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐      │
│  │ id (PK)     │──│ type        │──│ location(G) │──│ status      │      │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘      │
│         │                                                                    │
│         ├─ 1:N ──→ activity_joins (activityId)                             │
│         ├─ 1:N ──→ orders (activityId)                                     │
│         ├─ 1:N ──→ reports (activityId)                                    │
│         └─ 1:N ──→ favorites (activityId)                                  │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                                orders                                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐      │
│  │ id (PK)     │──│ orderNo(UK) │──│ userId      │──│ status      │      │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘      │
│         │                                                                    │
│         └─ 1:N ──→ payments (orderId)                                      │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                               wallets                                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                        │
│  │ id (PK)     │──│ userId(UK)  │──│ balance     │                        │
│  └─────────────┘  └─────────────┘  └─────────────┘                        │
│         │                                                                    │
│         └─ 1:N ──→ wallet_transactions (walletId)                          │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                             invite_codes                                    │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                        │
│  │ id (PK)     │──│ code (UK)   │──│ isActive    │                        │
│  └─────────────┘  └─────────────┘  └─────────────┘                        │
│         │                                                                    │
│         └─ 1:N ──→ invite_records (inviteCodeId)                           │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. 文档更新记录

| 版本 | 更新日期 | 更新人 | 更新内容 | 更新原因 |
|------|----------|--------|----------|----------|
| v1.0.3 | 2026-07-15 | AI 助手 | 前端发布活动页面添加活动规则、免责声明、注意事项表单 | 完善活动发布功能，支持填写完整活动信息 |
| v1.0.2 | 2026-07-14 | AI 助手 | 新增文档更新记录表 | 规范文档维护流程 |
| v1.0.1 | 2026-07-13 | AI 助手 | 新增 favorites 表、activities 表新增字段（cancelHoursBefore、rules、disclaimer、notes、cover） | 新增收藏功能和活动扩展字段 |
| v1.0.0 | 2026-07-13 | AI 助手 | 初始版本，包含所有核心表结构 | 项目初始化 |

---

**文档版本**：v1.0.3  
**创建日期**：2026-07-13  
**最后更新日期**：2026-07-15  
**数据模型来源**：`backend/prisma/schema.prisma`  
**维护规则**：数据库结构变更后必须同步更新本文档
