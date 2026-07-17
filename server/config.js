import 'dotenv/config'

function numberFromEnv(name, fallback) {
  const value = Number(process.env[name] ?? fallback)
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be a positive number`)
  return value
}

const nodeEnv = process.env.NODE_ENV || 'development'
const jwtSecret = process.env.JWT_SECRET || 'dev-only-change-this-secret'

if (nodeEnv === 'production' && jwtSecret === 'dev-only-change-this-secret') {
  throw new Error('JWT_SECRET must be set in production')
}

export const config = Object.freeze({
  nodeEnv,
  port: numberFromEnv('PORT', 3101),
  jwtSecret,
  jwtTtlSeconds: numberFromEnv('JWT_TTL_SECONDS', 60 * 60 * 12),
  syncEnabled: process.env.SYNC_ENABLED !== 'false',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean)
})
