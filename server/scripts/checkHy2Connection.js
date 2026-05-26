import { db } from '../db/database.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const auditLogPath = path.join(__dirname, '../logs/audit.log')

console.log('🔍 HY2 服务器连接状态检查\n')
console.log('=' .repeat(60))

const recentLogs = fs.readFileSync(auditLogPath, 'utf8')
  .split('\n')
  .filter(Boolean)
  .map(line => JSON.parse(line))
  .slice(-20)

const syncEvents = recentLogs.filter(log => 
  log.event.includes('sync_node') || log.event.includes('sync_service')
)

console.log('\n📊 最近 20 条同步相关日志:\n')
syncEvents.forEach((log, index) => {
  const time = new Date(log.time).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
  const event = log.event
  
  if (event === 'sync_node_netdev_completed') {
    const { nodeId, host, userName, deltaBytes, inserted } = log.detail
    const mb = (deltaBytes / 1024 / 1024).toFixed(2)
    console.log(`${index + 1}. ✅ [${time}]`)
    console.log(`   节点: ${nodeId} | 服务器: ${host}`)
    console.log(`   用户: ${userName} | 流量: ${mb} MB | 插入: ${inserted} 条`)
  } else if (event === 'sync_node_netdev_failed') {
    const { nodeId, host, error } = log.detail
    console.log(`${index + 1}. ❌ [${time}]`)
    console.log(`   节点: ${nodeId} | 服务器: ${host}`)
    console.log(`   错误: ${error}`)
  } else if (event === 'sync_service_started') {
    const { intervalMs } = log.detail
    const minutes = intervalMs / 60000
    console.log(`${index + 1}. 🔄 [${time}] 同步服务启动，间隔: ${minutes} 分钟`)
  } else if (event === 'sync_node_netdev_baseline_saved') {
    const { nodeId, host, interfaces, userName } = log.detail
    console.log(`${index + 1}. 📌 [${time}]`)
    console.log(`   节点: ${nodeId} | 服务器: ${host}`)
    console.log(`   基线已保存 | 网卡: ${interfaces.join(', ')} | 用户: ${userName}`)
  }
  console.log()
})

console.log('=' .repeat(60))

const lastSuccess = syncEvents.filter(e => e.event === 'sync_node_netdev_completed').slice(-1)[0]
const lastFail = syncEvents.filter(e => e.event === 'sync_node_netdev_failed').slice(-1)[0]

console.log('\n📈 连接状态总结:\n')

if (lastSuccess) {
  const time = new Date(lastSuccess.time).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
  const { host, deltaBytes } = lastSuccess.detail
  const mb = (deltaBytes / 1024 / 1024).toFixed(2)
  
  console.log(`✅ 最近成功同步: ${time}`)
  console.log(`   服务器: ${host}`)
  console.log(`   流量增量: ${mb} MB`)
}

if (lastFail) {
  const time = new Date(lastFail.time).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
  console.log(`\n⚠️  最近失败记录: ${time}`)
  console.log(`   错误: ${lastFail.detail.error}`)
}

const trafficCount = db.prepare('SELECT COUNT(*) as count FROM traffic_logs').get().count
const lastRecord = db.prepare(`
  SELECT timestamp, traffic_usage 
  FROM traffic_logs 
  ORDER BY timestamp DESC 
  LIMIT 1
`).get()

console.log(`\n💾 数据库统计:\n`)
console.log(`   总记录数: ${trafficCount} 条`)

if (lastRecord) {
  const time = new Date(lastRecord.timestamp).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })
  const mb = (lastRecord.traffic_usage / 1024 / 1024).toFixed(2)
  console.log(`   最新记录: ${time}`)
  console.log(`   流量大小: ${mb} MB`)
}

console.log('\n' + '=' .repeat(60))

if (lastSuccess && (!lastFail || new Date(lastSuccess.time) > new Date(lastFail.time))) {
  console.log('\n✅ 结论: 已成功连接到 HY2 服务器！\n')
} else {
  console.log('\n❌ 结论: 连接可能存在问题，请检查配置！\n')
}
