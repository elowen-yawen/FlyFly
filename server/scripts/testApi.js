import { db } from '../db/database.js'

console.log('🧪 测试后端 API 模拟请求...\n')
console.log('=' .repeat(60))

const { getTrafficReport } = await import('../services/trafficRepository.js')

console.log('\n📊 模拟 /api/user/traffic 请求\n')

try {
  const report = getTrafficReport('user001', {})
  
  console.log('✅ 成功获取流量报告:')
  console.log(JSON.stringify(report, null, 2))
  
  console.log('\n' + '=' .repeat(60))
  console.log('\n📋 前端期望的数据格式:')
  console.log(`
  {
    "month": "2026-05",
    "daily": [
      { "date": "05-26", "bytes": xxx },
      ...
    ],
    "monthly": [
      { "month": "2026-05", "bytes": xxx },
      ...
    ],
    "totalBytes": xxx
  }
  `)
  
  console.log('\n📋 实际返回的数据格式:')
  console.log(JSON.stringify(report, null, 2))
  
  if (report.daily.length === 0 && report.monthly.length === 0) {
    console.log('\n⚠️  警告: 没有找到该用户的流量数据！')
    console.log('可能原因:')
    console.log('  1. 用户名不匹配（数据库中是 user001）')
    console.log('  2. 数据已过期或被清理')
  } else {
    console.log('\n✅ 数据正常，可以正常返回给前端')
  }
  
} catch (error) {
  console.error('\n❌ 获取流量报告失败:', error)
}

console.log('\n' + '=' .repeat(60))
