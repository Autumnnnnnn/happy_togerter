# 本地开发环境配置指南

## 环境检查结果

当前机器已安装：

- Node.js / npm
- winget（Windows 包管理器）

当前机器未安装：

- Docker / Docker Compose
- PostgreSQL
- Redis
- 微信开发者工具

## 推荐方案：Docker Desktop（最省心）

安装 Docker Desktop 后，PostgreSQL、Redis 均通过容器运行，无需单独安装数据库服务。

### 1. 安装 Docker Desktop

以管理员身份打开 PowerShell，执行：

```powershell
winget install Docker.DockerDesktop --accept-package-agreements --accept-source-agreements
```

安装完成后重启电脑，并确保 Docker Desktop 启动。

### 2. 启动基础设施

在项目根目录执行：

```powershell
docker compose up -d postgres redis
```

### 3. 初始化数据库

```powershell
cd backend
npx prisma migrate dev --name init
npx prisma generate
```

### 4. 启动后端

```powershell
npm run start:dev
```

Swagger 文档地址：http://localhost:3000/api/docs

## 微信小程序客户端环境

1. 下载并安装微信开发者工具：
   https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html
2. 注册微信小程序账号，在「开发管理 → 开发设置」中获取 AppID 与 AppSecret。
3. 打开微信开发者工具，选择「导入项目」，目录指向 `frontend/miniprogram`。
4. 在 `frontend/miniprogram/project.config.json` 中把 `appid` 改为你的小程序 AppID。
5. 在 `frontend/miniprogram/app.js` 中把 `apiBaseUrl` 改为后端地址（本地开发可使用 `http://localhost:3000/api`）。
6. 在微信公众平台后台配置服务器域名（正式上线前必需）：
   - request 合法域名：`https://your-domain.com`
   - 本地开发可勾选「不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书」。
7. 点击「编译」预览小程序。

## 替代方案：本地安装 PostgreSQL + Redis

如果你不想用 Docker，可以单独安装。

### PostgreSQL + PostGIS

1. 下载并安装 PostgreSQL 16（含 Stack Builder）：
   https://www.postgresql.org/download/windows/
2. 通过 Stack Builder 安装 PostGIS 扩展。
3. 创建数据库：

```sql
CREATE DATABASE zuju;
\c zuju
CREATE EXTENSION postgis;
```

4. 修改 `backend/.env` 中的 `DATABASE_URL` 为用户名/密码。

### Redis

Windows 原生 Redis 已停止维护，推荐以下方式：

- 通过 WSL2 安装 Redis：

```bash
sudo apt update
sudo apt install redis-server
sudo service redis-server start
```

- 或使用 Memurai（Windows 商业版 Redis）：https://www.memurai.com/

## 环境变量说明

`backend/.env` 中的关键配置：

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/zuju?schema=public"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="change-me-in-production"

# 微信小程序
WECHAT_MINI_APPID="your-app-id"
WECHAT_MINI_SECRET="your-app-secret"
```

如果使用 Docker Compose，请在 `docker-compose.yml` 的 backend 服务环境变量中同步填写 `WECHAT_MINI_APPID` 与 `WECHAT_MINI_SECRET`。

## 验证步骤

1. 后端构建通过：

```powershell
cd backend
npm run build
```

2. 后端接口可访问：

```powershell
curl http://localhost:3000/api/health
```

3. 微信小程序可编译：

在微信开发者工具中点击「编译」，控制台无报错即可。

## 一键安装脚本

项目根目录提供了 `scripts/setup-windows.ps1`，以管理员身份运行可自动安装 Docker Desktop、PostgreSQL、Redis、微信开发者工具等依赖（根据你的选择）。
