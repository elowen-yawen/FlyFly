import { db } from '../db/database.js'

console.log('🔍 检查数据库状态...\n')

const totalCount = db.prepare('SELECT COUNT(*) as count FROM traffic_logs').get()
console.log(`总记录数: ${totalCount.count}`)

const recentRecords = db.prepare(`
  SELECT id, node_id, user_name, timestamp, traffic_usage
  FROM traffic_logs
  ORDER BY timestamp DESC
  LIMIT 10
`).all()

console.log('\n最近的 10 条记录:')
console.table(recentRecords)

const summary = db.prepare(`
  SELECT 
    user_name,
    COUNT(*) as count,
    SUM(traffic_usage) as total_bytes,
    MIN(timestamp) as first_record,
    MAX(timestamp) as last_record
  FROM traffic_logs
  GROUP BY user_name
`).all()

console.log('\n按用户统计:')
console.table(summary)

console.log('\n✅ 数据库检查完成')
