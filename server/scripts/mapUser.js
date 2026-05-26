import { db } from '../db/database.js'
import { hashPassword } from '../services/passwordService.js'

const username = process.argv[2]
const password = process.argv[3]
const hy2UserName = process.argv[4] || username

if (!username || !password) {
  console.error('Usage: node server/scripts/mapUser.js <username> <password> [hy2UserName]')
  process.exit(1)
}

db.prepare(`
  INSERT INTO users (username, password_hash, hy2_user_name, updated_at)
  VALUES (?, ?, ?, CURRENT_TIMESTAMP)
  ON CONFLICT(username) DO UPDATE SET
    password_hash = excluded.password_hash,
    hy2_user_name = excluded.hy2_user_name,
    updated_at = CURRENT_TIMESTAMP
`).run(username, hashPassword(password), hy2UserName)

const user = db.prepare(`
  SELECT id, username, hy2_user_name AS hy2UserName, updated_at AS updatedAt
  FROM users
  WHERE username = ?
`).get(username)

console.log(JSON.stringify({
  success: true,
  user
}, null, 2))
