import crypto from 'crypto'

const keyLength = 32
const scryptOptions = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }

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
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(String(password), salt, keyLength, scryptOptions).toString('hex')
  return `scrypt$${scryptOptions.N}$${scryptOptions.r}$${scryptOptions.p}$${salt}$${hash}`
}

export function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split('$')

  if (parts.length === 6 && parts[0] === 'scrypt') {
    const [, cost, blockSize, parallelization, salt, expectedHash] = parts
    const actualHash = crypto.scryptSync(String(password), salt, keyLength, {
      N: Number(cost),
      r: Number(blockSize),
      p: Number(parallelization),
      maxmem: 64 * 1024 * 1024
    }).toString('hex')
    return safeEqual(actualHash, expectedHash)
  }

  // Legacy SQLite accounts are accepted once and upgraded after a successful login.
  if (parts.length === 5 && parts[0] === 'pbkdf2') {
    const [, algorithm, iterationText, salt, expectedHash] = parts
    const actualHash = crypto
      .pbkdf2Sync(String(password), salt, Number(iterationText), keyLength, algorithm)
      .toString('hex')
    return safeEqual(actualHash, expectedHash)
  }

  return false
}

export function needsPasswordRehash(storedHash) {
  return !String(storedHash || '').startsWith(`scrypt$${scryptOptions.N}$${scryptOptions.r}$${scryptOptions.p}$`)
}
