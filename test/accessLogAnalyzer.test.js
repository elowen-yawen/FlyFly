import assert from 'node:assert/strict'
import test from 'node:test'
import { analyzeAccessLogText, parseAccessLogLine } from '../server/services/accessLogAnalyzer.js'

test('parses user traffic and timestamp', () => {
  assert.deepEqual(parseAccessLogLine('2026-07-17T10:00:00Z user=alice bytes=2048'), {
    user: 'alice',
    bytes: 2048,
    timestamp: '2026-07-17T10:00:00.000Z'
  })
})

test('aggregates access log traffic by user', async () => {
  const result = await analyzeAccessLogText('user=alice bytes=10\nuser=bob bytes=20\nuser=alice bytes=5\nignored')
  assert.deepEqual(result.summary, { totalLines: 4, matchedLines: 3, skippedLines: 1, totalBytes: 35 })
  assert.deepEqual(result.users, [
    { username: 'bob', bytes: 20, records: 1 },
    { username: 'alice', bytes: 15, records: 2 }
  ])
})
