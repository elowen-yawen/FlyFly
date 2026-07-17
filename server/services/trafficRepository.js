import { query } from '../db/database.js'

export async function insertTrafficLog(log) {
  const result = await query(
    `INSERT INTO traffic_logs (node_id, user_name, traffic_usage, recorded_at, source_key)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (source_key) DO NOTHING
     RETURNING id`,
    [String(log.nodeId), String(log.userName), Number(log.trafficUsage || 0), log.timestamp, log.sourceKey || null]
  )
  return { changes: result.rowCount }
}

export async function getTrafficReport(userName, options = {}) {
  const month = options.month || new Date().toISOString().slice(0, 7)
  const start = `${month}-01T00:00:00.000Z`
  const end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1)).toISOString()

  const [daily, monthly, total] = await Promise.all([
    query(
      `SELECT TO_CHAR(recorded_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS date,
              SUM(traffic_usage)::text AS bytes
       FROM traffic_logs
       WHERE user_name = $1 AND recorded_at >= $2 AND recorded_at < $3
       GROUP BY 1 ORDER BY 1`,
      [userName, start, end]
    ),
    query(
      `SELECT TO_CHAR(recorded_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month,
              SUM(traffic_usage)::text AS bytes
       FROM traffic_logs WHERE user_name = $1
       GROUP BY 1 ORDER BY 1`,
      [userName]
    ),
    query(
      `SELECT COALESCE(SUM(traffic_usage), 0)::text AS bytes
       FROM traffic_logs
       WHERE user_name = $1 AND recorded_at >= $2 AND recorded_at < $3`,
      [userName, start, end]
    )
  ])

  return { month, daily: daily.rows, monthly: monthly.rows, totalBytes: total.rows[0].bytes }
}
