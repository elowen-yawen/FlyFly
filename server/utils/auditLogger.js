import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const logDir = path.join(__dirname, '../logs')
const auditLogPath = path.join(logDir, 'audit.log')

const redactKeys = new Set([
  'password',
  'passwordHash',
  'privateKey',
  'privateKeyContent',
  'token',
  'authorization'
])

function redact(value) {
  if (Array.isArray(value)) {
    return value.map(item => redact(item))
  }

  if (!value || typeof value !== 'object') {
    return value
  }

  return Object.fromEntries(Object.entries(value).map(([key, item]) => {
    if (redactKeys.has(key)) {
      return [key, '[REDACTED]']
    }
    return [key, redact(item)]
  }))
}

export function writeAudit(event, detail = {}) {
  const entry = {
    time: new Date().toISOString(),
    event,
    detail: redact(detail)
  }

  try {
    fs.mkdirSync(logDir, { recursive: true })
    fs.appendFileSync(auditLogPath, `${JSON.stringify(entry)}\n`, 'utf8')
  } catch (error) {
    console.error('Failed to write audit log:', error.message)
  }

  console.log(`[audit] ${event}`, redact(detail))
}

export { auditLogPath }
