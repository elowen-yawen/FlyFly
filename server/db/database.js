import 'dotenv/config'
import pg from 'pg'

const { Pool } = pg

const connectionString = process.env.DATABASE_URL || 'postgresql://oversee:oversee@localhost:5432/oversee'
const pool = new Pool({
  connectionString,
  max: Number(process.env.DB_POOL_MAX || 10),
  idleTimeoutMillis: Number(process.env.DB_IDLE_TIMEOUT_MS || 30000),
  connectionTimeoutMillis: Number(process.env.DB_CONNECT_TIMEOUT_MS || 5000),
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined
})

pool.on('error', error => {
  console.error('Unexpected PostgreSQL pool error:', error.message)
})

export function query(text, values = []) {
  return pool.query(text, values)
}

export async function withTransaction(callback) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await callback(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function checkDatabase() {
  const result = await query('SELECT current_database() AS name, NOW() AS time')
  return result.rows[0]
}

export function closeDatabase() {
  return pool.end()
}

export const databaseInfo = {
  engine: 'postgresql',
  host: new URL(connectionString).hostname
}
