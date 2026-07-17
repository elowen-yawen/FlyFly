import { query } from '../db/database.js'

export async function findUserByUsername(username) {
  const result = await query(
    `SELECT id, username, password_hash, hy2_user_name, created_at, updated_at
     FROM users WHERE username = $1`,
    [String(username || '').trim()]
  )
  return result.rows[0]
}

export async function findUserById(id) {
  const result = await query(
    `SELECT id, username, hy2_user_name, created_at, updated_at
     FROM users WHERE id = $1`,
    [id]
  )
  return result.rows[0]
}

export async function updatePasswordHash(id, passwordHash) {
  await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, id])
}

export function toPublicUser(user) {
  if (!user) return null
  return {
    id: String(user.id),
    username: user.username,
    hy2UserName: user.hy2_user_name
  }
}
