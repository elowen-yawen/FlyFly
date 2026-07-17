import express from 'express'
import { signJwt } from '../services/jwtService.js'
import { hashPassword, needsPasswordRehash, verifyPassword } from '../services/passwordService.js'
import { findUserByUsername, toPublicUser, updatePasswordHash } from '../services/userRepository.js'
import { writeAudit } from '../utils/auditLogger.js'

const router = express.Router()

router.post('/auth/login', async (req, res) => {
  try {
    const username = String(req.body?.username || '').trim()
    const password = String(req.body?.password || '')

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'username and password are required'
      })
    }

    // Login checks PostgreSQL only. It does not connect to remote Hy2 nodes.
    const user = await findUserByUsername(username)
    if (!user || !verifyPassword(password, user.password_hash)) {
      writeAudit('auth_login_failed', { username })
      return res.status(401).json({
        success: false,
        message: 'invalid username or password'
      })
    }

    if (needsPasswordRehash(user.password_hash)) {
      await updatePasswordHash(user.id, hashPassword(password))
    }

    // Keep only identity fields in the JWT. Later APIs re-load the user by sub.
    const token = signJwt({
      sub: user.id,
      username: user.username,
      hy2UserName: user.hy2_user_name
    })

    writeAudit('auth_login_success', { userId: user.id, username: user.username })

    return res.json({
      success: true,
      data: {
        token,
        user: toPublicUser(user)
      }
    })
  } catch (error) {
    writeAudit('auth_login_error', { error: error.message })
    return res.status(500).json({
      success: false,
      message: 'login failed'
    })
  }
})

export default router
