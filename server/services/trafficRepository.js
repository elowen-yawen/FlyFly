/**
 * 流量数据存储层
 * 
 * 负责与 SQLite 数据库交互，提供流量数据的插入和查询功能
 * 
 * 核心功能：
 * 1. 插入流量日志记录（自动去重）
 * 2. 查询用户每日流量统计
 * 3. 查询用户每月流量统计
 * 4. 查询用户当月总流量
 */

import { db } from '../db/database.js'

/**
 * SQL 插入语句：插入流量日志
 * 使用 INSERT OR IGNORE 配合 source_key 唯一约束实现自动去重
 */
const insertTrafficStmt = db.prepare(`
  INSERT OR IGNORE INTO traffic_logs (node_id, user_name, traffic_usage, timestamp, source_key)
  VALUES (?, ?, ?, ?, ?)
`)

/**
 * SQL 查询语句：按日期分组统计流量
 * 查询指定用户在指定时间范围内的每日流量
 */
const dailyTrafficStmt = db.prepare(`
  SELECT date(timestamp) AS date, SUM(traffic_usage) AS bytes
  FROM traffic_logs
  WHERE user_name = ?
    AND timestamp >= ?
    AND timestamp < ?
  GROUP BY date(timestamp)
  ORDER BY date(timestamp)
`)

/**
 * SQL 查询语句：按月分组统计流量
 * 查询指定用户的每月流量汇总
 */
const monthlyTrafficStmt = db.prepare(`
  SELECT strftime('%Y-%m', timestamp) AS month, SUM(traffic_usage) AS bytes
  FROM traffic_logs
  WHERE user_name = ?
  GROUP BY strftime('%Y-%m', timestamp)
  ORDER BY month
`)

/**
 * SQL 查询语句：统计指定时间段内的总流量
 * 使用 COALESCE 确保没有数据时返回 0 而不是 NULL
 */
const totalTrafficStmt = db.prepare(`
  SELECT COALESCE(SUM(traffic_usage), 0) AS bytes
  FROM traffic_logs
  WHERE user_name = ?
    AND timestamp >= ?
    AND timestamp < ?
`)

/**
 * 插入流量日志记录
 * @param {Object} log - 流量日志对象
 * @param {string} log.nodeId - 节点ID
 * @param {string} log.userName - 用户名
 * @param {number} log.trafficUsage - 流量使用量（字节）
 * @param {string} log.timestamp - 时间戳
 * @param {string} log.sourceKey - 来源唯一标识（用于去重）
 * @returns {Object} - SQLite 执行结果
 */
export function insertTrafficLog(log) {
  return insertTrafficStmt.run(
    String(log.nodeId),
    String(log.userName),
    Number(log.trafficUsage || 0),
    String(log.timestamp),
    log.sourceKey || null
  )
}

/**
 * 获取用户流量报告
 * @param {string} userName - 用户名
 * @param {Object} options - 可选参数
 * @param {string} options.month - 指定月份（格式：YYYY-MM），默认为当前月份
 * @returns {Object} - 流量报告对象
 */
export function getTrafficReport(userName, options = {}) {
  // 默认获取当前月份的数据
  const month = options.month || new Date().toISOString().slice(0, 7)
  
  // 计算当月的开始和结束时间
  const start = `${month}-01T00:00:00.000Z`
  const end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1)).toISOString()

  // 返回流量报告
  return {
    month,
    daily: dailyTrafficStmt.all(userName, start, end),    // 每日流量数据
    monthly: monthlyTrafficStmt.all(userName),            // 每月流量汇总
    totalBytes: totalTrafficStmt.get(userName, start, end).bytes  // 当月总流量
  }
}