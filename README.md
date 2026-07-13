# 开心约搭子微信小程序 MVP

面向中国大陆市场的社交组局微信小程序，帮助用户找到志同道合的搭子，参与各类线下活动。

## 架构技术栈

### 客户端
- **框架**：微信小程序原生开发（WXML / WXSS / JavaScript）
- **UI 设计**：豆沙莓紫配色方案，卡片式布局，渐变色按钮
- **网络请求**：Promise 封装的 HTTP 请求工具
- **状态管理**：小程序原生数据绑定 + 全局变量

### 后端
- **框架**：NestJS 11.x（TypeScript）
- **数据库**：PostgreSQL 16 + PostGIS（地理位置计算）
- **ORM**：Prisma 7.x
- **缓存**：Redis 7.x（验证码、Token 缓存）
- **认证**：JWT 双 Token（Access Token + Refresh Token）
- **API 文档**：Swagger / OpenAPI
- **容器化**：Docker + Docker Compose

### 基础设施
- **定位服务**：小程序 `wx.getLocation` 获取坐标，服务端 PostGIS 计算距离
- **支付**：微信支付 JSAPI（后端预留模拟支付入口）

## 目录结构

```
.
├── backend/              NestJS 后端服务
│   ├── src/              源代码
│   │   ├── activities/   活动模块（CRUD、附近查询）
│   │   ├── auth/         认证模块（登录、注册、JWT）
│   │   ├── orders/       订单模块（下单、支付、退款）
│   │   ├── users/        用户模块（信息、资料更新）
│   │   ├── wallets/      钱包模块（余额、流水）
│   │   ├── common/       公共组件（守卫、装饰器）
│   │   ├── prisma/       Prisma 数据库服务
│   │   └── redis/        Redis 缓存服务
│   └── prisma/           Prisma Schema 定义
├── frontend/miniprogram/ 微信小程序源码
│   ├── pages/            页面
│   │   ├── index/        首页（附近活动列表）
│   │   ├── login/        登录页（微信/手机号/邮箱）
│   │   ├── create/       发布活动页
│   │   ├── detail/       活动详情页
│   │   ├── profile/      个人中心页
│   │   └── orders/       订单管理页
│   ├── utils/            工具函数
│   └── assets/           静态资源（图标）
├── docker-compose.yml    Docker Compose 配置
├── scripts/              部署脚本
├── DATABASE_SCHEMA.md    数据库表结构文档
└── PRODUCT_FEATURES.md   产品功能文档
```

## 快速启动

### 1. 启动基础设施

```bash
docker compose up -d postgres redis
```

### 2. 启动后端

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev --name init
npx prisma generate
npm run start:dev
```

Swagger 文档：http://localhost:3000/api/docs

### 3. 运行微信小程序

1. 下载微信开发者工具，导入 `frontend/miniprogram` 目录
2. 在 `project.config.json` 中填写 AppID
3. 在 `app.js` 中配置后端地址
4. 本地开发勾选「不校验合法域名」
5. 点击编译预览

## 核心功能模块

| 模块 | 功能 |
|------|------|
| **认证** | 微信静默登录、手机号+验证码、邮箱+密码、游客模式、邀请码 |
| **用户** | 用户信息、等级、资料更新 |
| **组局** | 发布活动、附近查询（按距离排序）、报名/取消、分类筛选 |
| **订单** | 预付款下单、模拟支付、订单状态管理、退款 |
| **钱包** | 余额查询、流水记录、冻结金额管理 |

## 版本更新记录

### v1.0.0（2026-07-13）
- ✅ 基础项目结构搭建
- ✅ 微信小程序原生开发环境配置
- ✅ NestJS 后端服务搭建
- ✅ PostgreSQL + PostGIS 数据库配置
- ✅ Redis 缓存服务配置
- ✅ JWT 认证模块（双 Token）
- ✅ 用户模块（注册、登录、信息查询）
- ✅ 活动模块（发布、列表、附近查询）
- ✅ 订单模块（下单、支付、退款）
- ✅ 钱包模块（余额、流水）
- ✅ 登录页 UI（微信/手机号/邮箱登录）
- ✅ 首页 UI（搜索、分类、活动列表）
- ✅ 发布页 UI（表单、图片上传）
- ✅ 活动详情页 UI（信息、参与成员、规则）
- ✅ 个人中心页 UI（统计、菜单）
- ✅ 订单页 UI（列表、状态筛选）
- ✅ 豆沙莓紫品牌配色方案
- ✅ Docker Compose 容器化部署
- ✅ 定位失败处理优化（支持手动选择位置）
- ✅ 活动地点支持手动输入（定位失败时的备选方案）
- ✅ 邮箱登录自动注册功能（首次登录自动创建账号）
- ✅ 忘记密码功能（邮箱验证码重置密码）

## 后续扩展

- 盲盒推荐：预留 `score`、`tags`、`merchantId`、`commissionRate` 字段
- 主理人模式：预留 `HOST`、`MERCHANT` 角色与分账接口
- AI 算法推荐：预留 `recommendations` 数据表
- 地图展示：接入腾讯位置服务或高德地图小程序 SDK

## 文档维护规则

> **重要**：每次更新代码前，必须先浏览以下三个 README.md 文档，了解当前项目状态和规范。更新代码后，必须同步更新相关文档。

### 文档维护流程

1. **更新前**：浏览以下三个文档，了解现有架构和功能
   - [根目录 README.md](README.md) - 全局项目概述
   - [后端 README.md](backend/README.md) - 后端技术架构和 API 接口
   - [前端 README.md](frontend/README.md) - 前端页面功能和设计规范

2. **更新后**：根据修改内容，同步更新相关文档
   - **新增功能**：在「版本更新记录」中添加新条目，在「核心功能模块」中更新描述
   - **修改功能**：更新相关章节的描述
   - **新增技术**：在「架构技术栈」中添加新技术
   - **API 变更**：更新后端 README.md 中的接口列表
   - **页面变更**：更新前端 README.md 中的页面功能说明

### 版本号规则

- 版本格式：`vX.Y.Z`
- `X`：重大版本更新（架构调整、核心功能重构）
- `Y`：功能版本更新（新增功能模块）
- `Z`：修复版本更新（Bug 修复、小优化）

### 文档结构规范

每个 README.md 应包含以下章节：
- **架构技术栈**：当前使用的技术和版本
- **项目结构**：目录树和文件说明
- **功能介绍**：核心功能模块说明
- **启动方式**：开发环境和生产环境启动指南
- **版本更新记录**：按时间倒序记录每次更新内容

## 合规提示

上线前必须完成：企业主体认证、小程序 ICP 备案、软件著作权、隐私政策与用户协议、手机号实名认证、内容审核机制。