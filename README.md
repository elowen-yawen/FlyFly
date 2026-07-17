# Oversee Platform

面向 Hysteria 2 节点的流量监测平台。前端采用 Vue 3 + Vite，API 采用 Express 5，持久化层已升级为 PostgreSQL，并提供版本化迁移、容器化开发环境、健康检查与自动化测试。

## 技术栈

- Vue 3、Vue Router、Element Plus、Vite
- Node.js 22+、Express 5、PostgreSQL、`pg` 连接池
- SSH2 节点采集、JWT 认证、Helmet、安全限流
- Docker Compose、本地环境变量、Node Test Runner

## 快速开始

要求 Node.js >= 22.12、npm 和 Docker（也可连接现有 PostgreSQL）。

```bash
cp .env.example .env
cp server/data/real_nodes.example.json server/data/real_nodes.local.json
docker compose up -d postgres
npm install
npm run server
```

另开终端启动前端：

```bash
npm run dev
```

- 前端：http://localhost:5173
- API：http://localhost:3101
- 存活检查：`GET /api/health/live`
- 就绪检查：`GET /api/health/ready`

首次启动会自动执行 `server/db/migrations` 下尚未应用的迁移。只有显式设置 `DEFAULT_ADMIN_PASSWORD` 时才会创建默认管理员，避免生产环境出现固定弱口令。

## 配置

复制 `.env.example` 后按环境修改：

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | PostgreSQL 连接串 |
| `DB_SSL` | 托管数据库要求 TLS 时设为 `true` |
| `JWT_SECRET` | 生产环境必填，建议使用至少 32 字节随机值 |
| `CORS_ORIGINS` | 允许的前端来源，多个值以逗号分隔 |
| `SYNC_ENABLED` | 是否启动后台定时采集 |
| `NODE_CONFIG_PATH` | 可选的节点配置文件路径 |

节点配置默认读取 `server/data/real_nodes.local.json`，该文件已被 Git 忽略。不要直接保存密码，使用 `passwordEnv` 指向环境变量：

```json
{
  "nodes": [{
    "id": "node-1",
    "host": "203.0.113.10",
    "username": "ubuntu",
    "passwordEnv": "HY2_NODE_1_PASSWORD",
    "syncMode": "netdev",
    "assignedUserName": "user001"
  }]
}
```

## 从 SQLite 迁移

先备份原数据库，启动 PostgreSQL 并配置 `DATABASE_URL`，然后执行：

```bash
SQLITE_PATH=server/data/flybird.sqlite npm run db:import:sqlite
```

导入脚本会迁移用户、流量记录和同步状态，并保留现有密码散列。重复数据通过唯一键跳过。完成后请核对 PostgreSQL 数据量，再决定是否归档 SQLite 文件。

## 常用命令

```bash
npm run dev          # Vite 前端开发服务
npm run dev:server   # 带文件监听的 API 服务
npm run db:migrate   # 手动运行 PostgreSQL 迁移
npm test             # 单元测试
npm run check        # 测试 + 生产构建
```

## API

| 方法 | 路径 | 认证 | 说明 |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | 否 | 登录并获取 JWT |
| `GET` | `/api/user/traffic` | Bearer JWT | 获取当前用户流量 |
| `POST` | `/api/sync/run` | Bearer JWT | 手动触发节点同步 |
| `GET` | `/api/plans` | 否 | 套餐列表 |
| `GET` | `/api/health/live` | 否 | 进程存活状态 |
| `GET` | `/api/health/ready` | 否 | PostgreSQL 就绪状态 |

生产部署时应由反向代理终止 HTTPS，并将 `NODE_ENV=production`、强随机 `JWT_SECRET`、受限的 `CORS_ORIGINS` 和数据库凭据注入运行环境。
