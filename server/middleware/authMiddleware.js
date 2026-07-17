import { verifyJwt } from '../services/jwtService.js'
import { findUserById, toPublicUser } from '../services/userRepository.js'

export default async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization || ''

    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'missing authorization token'
      })
    }

    const payload = verifyJwt(authHeader.slice('Bearer '.length))
    const user = await findUserById(payload.sub)

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'invalid token user'
      })
    }

    req.auth = payload
    req.user = toPublicUser(user)
    next()
  } catch {
    return res.status(401).json({
      success: false,
      message: 'invalid or expired token'
    })
  }
}
