import 'dotenv/config'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { migrate } from '../db/migrate.js'
import { closeDatabase, withTransaction } from '../db/database.js'

const sqlitePath = process.env.SQLITE_PATH || path.resolve('server/data/flybird.sqlite')
const sqlite = new DatabaseSync(sqlitePath, { readOnly: true })

await migrate()
await withTransaction(async client => {
  for (const user of sqlite.prepare('SELECT * FROM users').all()) {
    await client.query(
      `INSERT INTO users (id, username, password_hash, hy2_user_name, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (username) DO NOTHING`,
      [user.id, user.username, user.password_hash, user.hy2_user_name, user.created_at, user.updated_at]
    )
  }

  for (const row of sqlite.prepare('SELECT * FROM traffic_logs ORDER BY id').iterate()) {
    await client.query(
      `INSERT INTO traffic_logs (id, node_id, user_name, traffic_usage, recorded_at, source_key, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (source_key) DO NOTHING`,
      [row.id, row.node_id, row.user_name, row.traffic_usage, row.timestamp, row.source_key, row.created_at]
    )
  }

  for (const state of sqlite.prepare('SELECT * FROM sync_state').all()) {
    await client.query(
      `INSERT INTO sync_state (node_id, state_key, state_value, updated_at)
       VALUES ($1, $2, $3::jsonb, $4)
       ON CONFLICT (node_id, state_key) DO UPDATE SET state_value = EXCLUDED.state_value`,
      [state.node_id, state.state_key, state.state_value, state.updated_at]
    )
  }

  await client.query(`SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE(MAX(id), 1)) FROM users`)
  await client.query(`SELECT setval(pg_get_serial_sequence('traffic_logs', 'id'), COALESCE(MAX(id), 1)) FROM traffic_logs`)
})

sqlite.close()
await closeDatabase()
console.log('SQLite data migrated to PostgreSQL successfully')
