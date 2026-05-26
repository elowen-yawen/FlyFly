import { db } from '../db/database.js'
import { writeAudit } from '../utils/auditLogger.js'

console.log('开始清理测试数据...\n')

const totalBefore = db.prepare('SELECT COUNT(*) as count FROM traffic_logs').get().count
console.log(`清理前记录数: ${totalBefore}`)

const testRecords = db.prepare(`
  SELECT id, node_id, user_name, timestamp, substr(source_key, 1, 20) as key_preview
  FROM traffic_logs
  WHERE node_id LIKE '%test%'
     OR user_name LIKE '%test%'
     OR source_key LIKE '%test%'
  LIMIT 20
`).all()

if (testRecords.length > 0) {
  console.log('\n找到的测试数据示例:')
  console.table(testRecords)
  
  const deleteResult = db.prepare(`
    DELETE FROM traffic_logs
    WHERE node_id LIKE '%test%'
       OR user_name LIKE '%test%'
       OR source_key LIKE '%test%'
  `).run()
  
  console.log(`\n删除了 ${deleteResult.changes} 条测试数据`)
} else {
  console.log('\n未找到包含 "test" 关键字的测试数据')
}

const testTimestampRecords = db.prepare(`
  SELECT COUNT(*) as count
  FROM traffic_logs
  WHERE timestamp LIKE '2026-05-25%'
     OR timestamp LIKE '2026-05-26T0[0-7]:%'
`).get()

console.log(`清理前特定时间段的记录数: ${testTimestampRecords.count}`)

const totalAfter = db.prepare('SELECT COUNT(*) as count FROM traffic_logs').get().count
console.log(`\n清理后记录数: ${totalAfter}`)
console.log(`共删除: ${totalBefore - totalAfter} 条记录`)

writeAudit('test_data_cleaned', {
  deleted: totalBefore - totalAfter,
  remaining: totalAfter
})

console.log('\n✅ 测试数据清理完成！')
