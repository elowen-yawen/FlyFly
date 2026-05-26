import crypto from 'crypto'

const iterations = 120000
const keyLength = 32
const digest = 'sha256'

// timingSafeEqual avoids obvious timing leaks during password comparison.
function safeEqual(left, right) {
  const leftBuffer = Buffer.from(String(left), 'hex')
  const rightBuffer = Buffer.from(String(right), 'hex')

  if (leftBuffer.length !== rightBuffer.length) {
    return false
  }

  return crypto.timingSafeEqual(leftBuffer, rightBuffer)
}

export function hashPassword(password) {
  // Each password gets its own salt, so equal passwords do not store equal hashes.
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.pbkdf2Sync(String(password), salt, iterations, keyLength, digest).toString('hex')
  return `pbkdf2$${digest}$${iterations}$${salt}$${hash}`
}

export function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split('$')

  if (parts.length !== 5 || parts[0] !== 'pbkdf2') {
    return false
  }

  const [, algorithm, iterationText, salt, expectedHash] = parts
  const actualHash = crypto
    .pbkdf2Sync(String(password), salt, Number(iterationText), keyLength, algorithm)
    .toString('hex')

  return safeEqual(actualHash, expectedHash)
}
