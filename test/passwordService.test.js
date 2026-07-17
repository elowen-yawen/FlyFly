import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import test from 'node:test'
import { hashPassword, needsPasswordRehash, verifyPassword } from '../server/services/passwordService.js'

test('password hashes are salted and verifiable', () => {
  const first = hashPassword('correct horse battery staple')
  const second = hashPassword('correct horse battery staple')
  assert.notEqual(first, second)
  assert.equal(verifyPassword('correct horse battery staple', first), true)
  assert.equal(verifyPassword('wrong', first), false)
  assert.equal(needsPasswordRehash(first), false)
})

test('legacy PBKDF2 hashes remain valid and are marked for upgrade', () => {
  const salt = '7a21d6ecee171c3ca661576167c35ea2'
  const expected = crypto.pbkdf2Sync('legacy-password', salt, 120000, 32, 'sha256').toString('hex')
  const legacy = `pbkdf2$sha256$120000$${salt}$${expected}`
  assert.equal(verifyPassword('legacy-password', legacy), true)
  assert.equal(needsPasswordRehash(legacy), true)
})
