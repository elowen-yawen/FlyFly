import { db } from '../db/database.js'

const findByUsernameStmt = db.prepare(`
  SELECT id, username, password_hash, hy2_user_name, created_at, updated_at
  FROM users
  WHERE username = ?
`)

const findByIdStmt = db.prepare(`
  SELECT id, username, hy2_user_name, created_at, updated_at
  FROM users
  WHERE id = ?
`)

export function findUserByUsername(username) {
  return findByUsernameStmt.get(String(username || '').trim())
}

export function findUserById(id) {
  return findByIdStmt.get(Number(id))
}

export function toPublicUser(user) {
  if (!user) {
    return null
  }

  return {
    id: user.id,
    username: user.username,
    hy2UserName: user.hy2_user_name
  }
}
