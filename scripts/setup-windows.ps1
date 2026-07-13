#Requires -RunAsAdministrator
<#
.SYNOPSIS
    组局约搭子微信小程序 MVP 本地开发环境一键安装脚本（Windows）
.DESCRIPTION
    检查并安装 Docker Desktop、PostgreSQL、Redis、微信开发者工具等依赖。
    安装完成后需要重启电脑并手动启动 Docker Desktop。
#>

param(
    [switch]$SkipDocker,
    [switch]$SkipPostgres,
    [switch]$SkipRedis,
    [switch]$SkipWechatDevTools
)

function Test-Command {
    param([string]$Name)
    return [bool](Get-Command -Name $Name -ErrorAction SilentlyContinue)
}

function Install-IfMissing {
    param(
        [string]$Command,
        [string]$WingetId,
        [string]$DisplayName
    )
    if (Test-Command $Command) {
        Write-Host "$DisplayName 已安装" -ForegroundColor Green
        return $true
    }
    Write-Host "正在安装 $DisplayName ..." -ForegroundColor Cyan
    try {
        winget install $WingetId --accept-package-agreements --accept-source-agreements --silent
        Write-Host "$DisplayName 安装完成" -ForegroundColor Green
        return $true
    } catch {
        Write-Host "$DisplayName 安装失败：$_" -ForegroundColor Red
        return $false
    }
}

Write-Host "===== 组局约搭子微信小程序 MVP 环境配置 =====" -ForegroundColor Cyan

# 检查 winget
if (-not (Test-Command winget)) {
    Write-Host "未检测到 winget，请先安装 Windows Package Manager 或以管理员身份运行本脚本。" -ForegroundColor Red
    exit 1
}

# Node.js
if (Test-Command node) {
    Write-Host "Node.js 已安装：$(node --version)" -ForegroundColor Green
} else {
    Write-Host "正在安装 Node.js LTS ..." -ForegroundColor Cyan
    winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements --silent
}

# Docker Desktop
if (-not $SkipDocker) {
    Install-IfMissing -Command docker -WingetId Docker.DockerDesktop -DisplayName "Docker Desktop"
}

# PostgreSQL
if (-not $SkipPostgres) {
    Install-IfMissing -Command psql -WingetId PostgreSQL.PostgreSQL.16 -DisplayName "PostgreSQL 16"
    Write-Host "注意：安装完成后请通过 Stack Builder 安装 PostGIS 扩展。" -ForegroundColor Yellow
}

# Redis (Memurai)
if (-not $SkipRedis) {
    if (Test-Command redis-cli) {
        Write-Host "Redis 已安装" -ForegroundColor Green
    } else {
        Write-Host "Windows 原生 Redis 已停止维护，推荐方案：" -ForegroundColor Yellow
        Write-Host "  1. 使用 Docker 运行 Redis：docker run -d -p 6379:6379 redis:7-alpine" -ForegroundColor Yellow
        Write-Host "  2. 安装 Memurai：https://www.memurai.com/" -ForegroundColor Yellow
        Write-Host "  3. 在 WSL2 中安装 redis-server" -ForegroundColor Yellow
    }
}

# 微信开发者工具
if (-not $SkipWechatDevTools) {
    $wechatDevToolsPath = "${env:PROGRAMFILES(x86)}\Tencent\微信web开发者工具\cli.bat"
    if (Test-Path $wechatDevToolsPath) {
        Write-Host "微信开发者工具已安装" -ForegroundColor Green
    } else {
        Write-Host "微信开发者工具请手动下载安装：" -ForegroundColor Yellow
        Write-Host "  https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html" -ForegroundColor Yellow
        Write-Host "安装完成后，请注册微信小程序账号并获取 AppID 与 AppSecret。" -ForegroundColor Yellow
    }
}

Write-Host "" -ForegroundColor Cyan
Write-Host "===== 安装检查完成 =====" -ForegroundColor Cyan
Write-Host "如果安装了 Docker Desktop，请重启电脑并启动 Docker，然后运行：" -ForegroundColor Yellow
Write-Host "  docker compose up -d postgres redis" -ForegroundColor White
Write-Host "然后初始化数据库：" -ForegroundColor Yellow
Write-Host "  cd backend; npx prisma migrate dev --name init" -ForegroundColor White
Write-Host "启动后端：" -ForegroundColor Yellow
Write-Host "  npm run start:dev" -ForegroundColor White
Write-Host "Swagger 地址：http://localhost:3000/api/docs" -ForegroundColor White
Write-Host "微信小程序：" -ForegroundColor Yellow
Write-Host "  用微信开发者工具导入 frontend/miniprogram 目录" -ForegroundColor White
