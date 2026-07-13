# 开心约搭子 - 后端服务

基于 NestJS 构建的微信小程序后端 API 服务。

## 架构技术栈

| 类别 | 技术 | 版本 | 说明 |
|------|------|------|------|
| **框架** | NestJS | 11.x | 渐进式 Node.js 框架，TypeScript |
| **语言** | TypeScript | 5.7.x | 类型安全的 JavaScript 超集 |
| **数据库** | PostgreSQL | 16 | 关系型数据库，配合 PostGIS 处理地理位置 |
| **ORM** | Prisma | 7.x | 类型安全的数据库 ORM |
| **缓存** | Redis | 7.x | 验证码缓存、Token 缓存、热点数据缓存 |
| **认证** | JWT | - | 双 Token 机制（Access + Refresh） |
| **API 文档** | Swagger | - | OpenAPI 3.0 规范自动生成 |
| **HTTP 客户端** | Axios | 1.x | 用于微信 API 请求 |
| **密码加密** | bcrypt | 6.x | 用户密码安全存储 |
| **校验** | class-validator | 0.15.x | DTO 数据校验 |
| **文件上传** | multer | 1.x | 文件上传处理 |
| **静态文件服务** | @nestjs/serve-static | 4.x | 静态资源访问 |

## 项目结构

```
src/
├── activities/           # 活动模块
│   ├── dto/             # 数据传输对象
│   │   ├── create-activity.dto.ts
│   │   ├── update-activity.dto.ts
│   │   └── nearby-activities.dto.ts
│   ├── activities.controller.ts    # REST API 控制器
│   ├── activities.service.ts       # 业务逻辑服务
│   └── activities.module.ts        # 模块定义
├── auth/                 # 认证模块
│   ├── dto/             # 登录/注册 DTO
│   ├── strategies/      # Passport 策略
│   │   └── jwt.strategy.ts
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   └── auth.module.ts
├── orders/               # 订单模块
│   ├── dto/
│   ├── orders.controller.ts
│   ├── orders.service.ts
│   └── orders.module.ts
├── users/                # 用户模块
│   ├── users.controller.ts
│   ├── users.service.ts
│   └── users.module.ts
├── wallets/              # 钱包模块
│   ├── controller.ts     # 余额查询控制器
│   ├── wallets.controller.ts      # 流水查询控制器
│   ├── wallets.service.ts
│   └── wallets.module.ts
├── uploads/              # 文件上传模块
│   ├── uploads.controller.ts      # 文件上传接口
│   ├── uploads.service.ts         # 文件处理服务
│   └── uploads.module.ts          # 模块定义
├── common/               # 公共组件
│   ├── decorators/       # 自定义装饰器
│   │   ├── current-user.decorator.ts
│   │   └── roles.decorator.ts
│   ├── guards/           # 守卫
│   │   ├── jwt-auth.guard.ts
│   │   └── roles.guard.ts
│   └── common.module.ts
├── prisma/               # Prisma 数据库服务
│   ├── prisma.service.ts
│   └── prisma.module.ts
├── redis/                # Redis 缓存服务
│   ├── redis.service.ts
│   └── redis.module.ts
├── app.module.ts         # 根模块（含静态文件服务配置）
├── app.controller.ts     # 根控制器
└── main.ts               # 应用入口
```

### 上传文件存储

上传的文件存储在 `backend/uploads/` 目录下，通过 `ServeStaticModule` 提供静态文件访问，访问路径为 `/uploads/filename.ext`。

## API 接口

### 认证接口
| 方法 | 路径 | 描述 |
|------|------|------|
| POST | `/auth/login/wechat` | 微信小程序登录 |
| POST | `/auth/login/phone` | 手机号+验证码登录 |
| POST | `/auth/login/email` | 邮箱+密码登录（首次登录自动注册） |
| POST | `/auth/register/email` | 邮箱注册 |
| POST | `/auth/email-code` | 发送邮箱验证码 |
| POST | `/auth/reset-password` | 重置密码 |
| POST | `/auth/send-code` | 发送验证码 |
| POST | `/auth/bind-phone` | 绑定手机号 |
| POST | `/auth/guest` | 游客模式登录 |

### 用户接口
| 方法 | 路径 | 描述 |
|------|------|------|
| GET | `/users/me` | 获取当前用户信息 |
| PUT | `/users/me` | 更新用户资料 |
| GET | `/users/activities` | 获取用户发布/参与的活动 |
| GET | `/users/me/activities/created` | 获取用户发布的活动列表 |
| GET | `/users/me/activities/joined` | 获取用户参与的活动列表 |

### 活动接口
| 方法 | 路径 | 描述 |
|------|------|------|
| POST | `/activities` | 创建活动 |
| GET | `/activities` | 获取活动列表 |
| GET | `/activities/:id` | 获取活动详情 |
| PUT | `/activities/:id` | 更新活动 |
| DELETE | `/activities/:id` | 删除活动 |
| GET | `/activities/nearby` | 附近活动查询 |
| POST | `/activities/:id/join` | 报名活动 |
| POST | `/activities/:id/leave` | 取消报名 |
| POST | `/activities/:id/favorite` | 收藏/取消收藏活动 |
| GET | `/activities/:id/is-favorited` | 查询是否收藏 |
| GET | `/activities/favorites` | 获取收藏列表 |

### 订单接口
| 方法 | 路径 | 描述 |
|------|------|------|
| POST | `/orders` | 创建订单 |
| GET | `/orders` | 获取订单列表 |
| GET | `/orders/:id` | 获取订单详情 |
| POST | `/orders/:id/pay` | 支付订单 |
| POST | `/orders/:id/refund` | 退款 |
| POST | `/orders/:id/cancel` | 取消订单 |

### 钱包接口
| 方法 | 路径 | 描述 |
|------|------|------|
| GET | `/wallets/balance` | 获取钱包余额 |
| GET | `/wallets/transactions` | 获取流水记录 |

### 文件上传接口
| 方法 | 路径 | 描述 |
|------|------|------|
| POST | `/uploads/image` | 上传图片（支持 jpg、jpeg、png、gif，最大 10MB） |

**图片上传说明**：
- 请求方式：`multipart/form-data`，文件字段名：`file`
- 返回数据：`{ success: true, url: '/uploads/xxx.jpg', filename: 'xxx.jpg' }`
- 访问地址：`http://localhost:3000/uploads/xxx.jpg`

## 启动方式

### 开发环境

```bash
# 安装依赖
npm install

# 数据库迁移
npx prisma migrate dev --name init

# 生成 Prisma Client
npx prisma generate

# 启动开发服务器
npm run start:dev
```

### 生产环境

```bash
# 构建
npm run build

# 启动
npm run start:prod
```

### Docker 部署

```bash
docker compose up -d
```

## 配置说明

配置文件：`.env`（从 `.env.example` 复制）

| 配置项 | 说明 |
|--------|------|
| `DATABASE_URL` | PostgreSQL 连接字符串 |
| `REDIS_URL` | Redis 连接地址 |
| `JWT_SECRET` | JWT 密钥 |
| `JWT_EXPIRES_IN` | Access Token 有效期 |
| `JWT_REFRESH_EXPIRES_IN` | Refresh Token 有效期 |
| `WECHAT_MINI_APPID` | 微信小程序 AppID |
| `WECHAT_MINI_SECRET` | 微信小程序 AppSecret |
| `PORT` | 服务端口（默认 3000） |

## 数据库 Schema

核心实体：
- **User**：用户（昵称、头像、等级、角色）
- **Activity**：活动（标题、类型、地点、时间、人数、价格）
- **Order**：订单（活动、参与者、金额、状态）
- **Wallet**：钱包（余额、冻结金额）
- **WalletTransaction**：钱包流水

## 版本更新记录

### v1.0.2（2026-07-14）
- ✅ 文件上传模块（uploads）：图片上传接口、文件存储服务
- ✅ ServeStaticModule 静态文件服务配置（NestJS 11.x 兼容）
- ✅ 图片文件类型验证（jpg、jpeg、png、gif）
- ✅ 文件大小限制（最大 10MB）
- ✅ 随机文件名生成（32位十六进制）
- ✅ 新增依赖：multer、@nestjs/serve-static

### v1.0.1（2026-07-13）
- ✅ 活动取消功能（时间限制检查、订单自动退款）
- ✅ 收藏功能（收藏/取消收藏、收藏列表查询）
- ✅ 用户发布/参与活动列表接口
- ✅ Activity 表新增字段：cancelHoursBefore、rules、disclaimer、notes、cover
- ✅ 新增 Favorite 收藏表
- ✅ CreateActivityDto 添加新字段验证

### v1.0.0（2026-07-13）
- ✅ NestJS 11.x 项目初始化
- ✅ Prisma ORM 配置
- ✅ PostgreSQL + PostGIS 数据库集成
- ✅ Redis 缓存服务集成
- ✅ JWT 双 Token 认证机制
- ✅ 微信小程序登录（code2Session）
- ✅ 手机号+验证码登录
- ✅ 邮箱+密码登录/注册
- ✅ 游客模式登录
- ✅ 用户信息管理
- ✅ 活动 CRUD 操作
- ✅ 附近活动查询（PostGIS 距离计算）
- ✅ 活动报名/取消
- ✅ 订单创建与管理
- ✅ 模拟支付接口
- ✅ 退款接口
- ✅ 钱包余额与流水查询
- ✅ Swagger API 文档自动生成
- ✅ Docker Compose 容器化配置

## API 文档

启动服务后访问：http://localhost:3000/api/docs

## 文档维护规则

> **重要**：每次更新代码前，必须先浏览以下三个 README.md 文档，了解当前项目状态和规范。更新代码后，必须同步更新相关文档。

### 文档维护流程

1. **更新前**：浏览以下三个文档，了解现有架构和功能
   - [根目录 README.md](../README.md) - 全局项目概述
   - [后端 README.md](README.md) - 后端技术架构和 API 接口
   - [前端 README.md](../frontend/README.md) - 前端页面功能和设计规范

2. **更新后**：根据修改内容，同步更新相关文档
   - **新增功能**：在「版本更新记录」中添加新条目
   - **修改功能**：更新相关章节的描述
   - **新增技术**：在「架构技术栈」中添加新技术
   - **API 变更**：更新本文件中的「API 接口」列表

### 版本号规则

- 版本格式：`vX.Y.Z`
- `X`：重大版本更新（架构调整、核心功能重构）
- `Y`：功能版本更新（新增功能模块）
- `Z`：修复版本更新（Bug 修复、小优化）

## License

MIT