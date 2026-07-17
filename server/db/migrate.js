import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { hashPassword } from '../services/passwordService.js'
import { query, withTransaction } from './database.js'

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations')

export async function migrate() {
  await query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  const files = (await fs.readdir(migrationsDir)).filter(name => name.endsWith('.sql')).sort()
  const applied = new Set((await query('SELECT name FROM schema_migrations')).rows.map(row => row.name))

  for (const name of files) {
    if (applied.has(name)) continue
    const sql = await fs.readFile(path.join(migrationsDir, name), 'utf8')
    await withTransaction(async client => {
      await client.query(sql)
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name])
    })
    console.log(`Applied database migration: ${name}`)
  }
}

export async function seedAdmin() {
  const password = process.env.DEFAULT_ADMIN_PASSWORD
  if (!password) return

  await query(
    `INSERT INTO users (username, password_hash, hy2_user_name)
     VALUES ($1, $2, $3)
     ON CONFLICT (username) DO NOTHING`,
    ['admin', hashPassword(password), process.env.DEFAULT_HY2_USER || 'admin']
  )
}
