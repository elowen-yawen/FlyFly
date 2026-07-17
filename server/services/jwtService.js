import crypto from 'crypto'
import { config } from '../config.js'

const secret = config.jwtSecret
const defaultTtlSeconds = config.jwtTtlSeconds

// Small HS256 JWT helper without extra dependencies. Set JWT_SECRET in production.
function base64url(input) {
  return Buffer.from(JSON.stringify(input)).toString('base64url')
}

function signPart(value) {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url')
}

export function signJwt(payload, ttlSeconds = defaultTtlSeconds) {
  const now = Math.floor(Date.now() / 1000)
  const header = base64url({ alg: 'HS256', typ: 'JWT' })
  const body = base64url({
    ...payload,
    iat: now,
    exp: now + ttlSeconds
  })
  const signature = signPart(`${header}.${body}`)

  return `${header}.${body}.${signature}`
}

export function verifyJwt(token) {
  const [header, body, signature] = String(token || '').split('.')

  if (!header || !body || !signature) {
    throw new Error('Invalid token format')
  }

  const expected = signPart(`${header}.${body}`)
  const expectedBuffer = Buffer.from(expected)
  const actualBuffer = Buffer.from(signature)

  if (expectedBuffer.length !== actualBuffer.length || !crypto.timingSafeEqual(expectedBuffer, actualBuffer)) {
    throw new Error('Invalid token signature')
  }

  const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
    throw new Error('Token expired')
  }

  return payload
}
