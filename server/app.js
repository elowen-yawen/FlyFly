/**
 * HY2 流量监测系统 - 后端主入口文件
 * 
 * 主要功能：
 * 1. 创建 Express 服务器并配置中间件
 * 2. 注册 API 路由（认证、流量数据、同步）
 * 3. 启动定时同步服务，定期从远程 HY2 服务器获取流量数据
 * 
 * 技术栈：
 * - Express.js: 后端框架
 * - SQLite: 轻量级数据库存储
 * - SSH2: 远程服务器连接
 */

import express from 'express'
import cors from 'cors'

// 导入路由模块
import authRoutes from './routes/auth.js'      // 用户认证路由
import trafficRoutes from './routes/traffic.js'  // 流量数据路由
import syncRoutes from './routes/sync.js'      // 数据同步路由

// 导入核心服务
import syncService from './services/syncService.js'  // SSH同步服务
import { dbPath } from './db/database.js'           // 数据库路径
import { writeAudit } from './utils/auditLogger.js' // 审计日志工具

// 创建 Express 应用实例
const app = express()
const port = Number(process.env.PORT || 3101)  // 服务端口，默认3101

/**
 * 全局中间件配置
 */
app.use(cors())  // 允许跨域请求（前端和后端端口不同）
app.use(express.json({ limit: '1mb' }))  // 解析JSON请求体，限制大小1MB

/**
 * API健康检查接口
 * 用于检查服务是否正常运行
 */
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      database: dbPath,
      time: new Date().toISOString()
    }
  })
})

/**
 * 套餐管理接口
 * GET /api/plans 和 GET /plans - 获取所有套餐信息
 */
const plansData = {
  monthlyPlans: [
    { id: 1, name: '入门版', price: 99, period: '月', traffic: '10GB', features: ['每日数据报告', '基础流量分析', '7天数据保留', '邮件提醒'], popular: false, multiplier: 1 },
    { id: 2, name: '专业版', price: 199, period: '月', traffic: '50GB', features: ['实时数据监测', '高级流量分析', '30天数据保留', 'API访问', '多设备支持'], popular: true, multiplier: 1.5 }
  ],
  trafficPlans: [
    { id: 3, name: '基础流量包', price: 29, period: '永久', traffic: '100GB', features: ['一次性购买', '流量不过期', '适合轻度使用'], popular: false, multiplier: 1 },
    { id: 4, name: '高级流量包', price: 99, period: '永久', traffic: '500GB', features: ['一次性购买', '流量不过期', '适合重度使用'], popular: true, multiplier: 1.5 }
  ]
}

// 支持两种路径：/api/plans 和 /plans
app.get('/api/plans', (req, res) => {
  res.json({ success: true, data: plansData })
})

app.get('/plans', (req, res) => {
  res.json({ success: true, data: plansData })
})

/**
 * 注册API路由
 */
app.use('/api', authRoutes)      // 认证相关接口 /api/auth/*
app.use('/api', trafficRoutes)   // 流量数据接口 /api/user/traffic
app.use('/api', syncRoutes)      // 手动同步接口 /api/sync/run

/**
 * 404处理：未知API路由返回JSON格式错误
 */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'api endpoint not found'
  })
})

/**
 * 全局错误处理中间件
 * 捕获所有未处理的错误，记录审计日志并返回通用错误信息
 */
app.use((error, req, res, next) => {
  writeAudit('api_unhandled_error', {
    method: req.method,
    path: req.path,
    error: error.message
  })
  res.status(500).json({
    success: false,
    message: 'internal server error'
  })
})

/**
 * 启动服务器
 */
app.listen(port, () => {
  console.log(`API server running on http://localhost:${port}`)
  console.log(`SQLite database: ${dbPath}`)

  // 启动定时同步服务（可通过环境变量 SYNC_ENABLED=false 禁用）
  if (process.env.SYNC_ENABLED !== 'false') {
    syncService.start()
    console.log('数据同步服务已启动，将每5分钟自动同步一次')
  }
})