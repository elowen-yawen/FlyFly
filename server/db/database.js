import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { DatabaseSync } from 'node:sqlite'
import { hashPassword } from '../services/passwordService.js'
import { writeAudit } from '../utils/auditLogger.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, '../data')
const dbPath = process.env.SQLITE_PATH || path.join(dataDir, 'flybird.sqlite')

fs.mkdirSync(dataDir, { recursive: true })

const db = new DatabaseSync(dbPath)

// WAL 模式适合 API 读多写少的场景，读写互相阻塞更少。
db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')

db.exec(`
  -- Platform users. hy2_user_name maps a login account to traffic ownership.
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    hy2_user_name TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  -- Traffic rows copied from remote nodes. Frontend reports only read this table.
  CREATE TABLE IF NOT EXISTS traffic_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    node_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    traffic_usage INTEGER NOT NULL,
    timestamp TEXT NOT NULL,
    source_key TEXT UNIQUE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
  CREATE INDEX IF NOT EXISTS idx_traffic_user_time ON traffic_logs(user_name, timestamp);
  CREATE INDEX IF NOT EXISTS idx_traffic_node_time ON traffic_logs(node_id, timestamp);

  -- Sync state such as last network counters, used to avoid double counting.
  CREATE TABLE IF NOT EXISTS sync_state (
    node_id TEXT NOT NULL,
    state_key TEXT NOT NULL,
    state_value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (node_id, state_key)
  );
`)

function tableCount(tableName) {
  return db.prepare(`SELECT COUNT(*) AS count FROM ${tableName}`).get().count
}

function seedUsersFromJson() {
  if (tableCount('users') > 0) {
    return
  }

  const usersJsonPath = path.join(dataDir, 'users.json')
  const insert = db.prepare(`
    INSERT INTO users (username, password_hash, hy2_user_name)
    VALUES (?, ?, ?)
  `)

  try {
    // Import existing JSON users once, so old local accounts still work.
    if (fs.existsSync(usersJsonPath)) {
      const parsed = JSON.parse(fs.readFileSync(usersJsonPath, 'utf8'))
      const users = Array.isArray(parsed.users) ? parsed.users : []

      for (const user of users) {
        if (!user.username || !user.password) {
          continue
        }

        insert.run(
          String(user.username),
          hashPassword(String(user.password)),
          String(user.hy2UserName || user.hy2_user_name || user.username)
        )
      }
    }

    if (tableCount('users') === 0) {
      insert.run(
        'admin',
        hashPassword(process.env.DEFAULT_ADMIN_PASSWORD || 'admin123456'),
        process.env.DEFAULT_HY2_USER || 'admin'
      )
      writeAudit('default_admin_seeded', {
        username: 'admin',
        hy2UserName: process.env.DEFAULT_HY2_USER || 'admin'
      })
    }
  } catch (error) {
    writeAudit('seed_users_failed', { error: error.message })
    throw error
  }
}

seedUsersFromJson()

export { db, dbPath }
