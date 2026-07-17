import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { config } from './config.js'
import authRoutes from './routes/auth.js'
import trafficRoutes from './routes/traffic.js'
import syncRoutes from './routes/sync.js'
import syncService from './services/syncService.js'
import { checkDatabase, closeDatabase, databaseInfo } from './db/database.js'
import { migrate, seedAdmin } from './db/migrate.js'
import { writeAudit } from './utils/auditLogger.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(helmet())
  app.use(cors({
    origin(origin, callback) {
      if (!origin || config.corsOrigins.includes(origin)) return callback(null, true)
      const error = new Error('origin is not allowed by CORS')
      error.status = 403
      return callback(error)
    },
    credentials: true
  }))
  app.use(express.json({ limit: '1mb' }))
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8' }))

  app.get('/api/health/live', (req, res) => {
    res.json({ success: true, data: { status: 'ok', time: new Date().toISOString() } })
  })

  app.get('/api/health/ready', async (req, res) => {
    try {
      const database = await checkDatabase()
      res.json({ success: true, data: { status: 'ready', database: databaseInfo.engine, databaseTime: database.time } })
    } catch {
      res.status(503).json({ success: false, message: 'database is unavailable' })
    }
  })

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

  app.get(['/api/plans', '/plans'], (req, res) => res.json({ success: true, data: plansData }))
  app.use('/api', authRoutes, trafficRoutes, syncRoutes)

  if (config.nodeEnv === 'production') {
    const distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist')
    app.use(express.static(distDir, { index: false, maxAge: '1d' }))
    app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => res.sendFile(path.join(distDir, 'index.html')))
  }

  app.use((req, res) => res.status(404).json({ success: false, message: 'api endpoint not found' }))
  app.use((error, req, res, next) => {
    writeAudit('api_unhandled_error', { method: req.method, path: req.path, error: error.message })
    res.status(error.status || 500).json({ success: false, message: 'request failed' })
  })
  return app
}

export async function startServer() {
  await migrate()
  await seedAdmin()
  const app = createApp()
  const server = app.listen(config.port, () => {
    console.log(`API server listening on http://localhost:${config.port}`)
    console.log(`Database: ${databaseInfo.engine}@${databaseInfo.host}`)
    if (config.syncEnabled) syncService.start()
  })

  const shutdown = async signal => {
    console.log(`${signal} received, shutting down`)
    syncService.stop()
    server.close(async () => {
      await closeDatabase()
      process.exit(0)
    })
    setTimeout(() => process.exit(1), 10000).unref()
  }
  process.once('SIGINT', () => shutdown('SIGINT'))
  process.once('SIGTERM', () => shutdown('SIGTERM'))
  return server
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  startServer().catch(error => {
    console.error('Failed to start API server:', error)
    process.exit(1)
  })
}
