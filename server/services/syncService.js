/**
 * HY2 流量同步服务
 * 
 * 核心功能：
 * 1. 通过 SSH 连接远程 HY2 服务器
 * 2. 读取服务器的网络流量数据（支持两种模式）：
 *    - netdev 模式：读取 /proc/net/dev 获取网卡累计流量
 *    - access.log 模式：读取 hysteria 访问日志
 * 3. 计算流量增量并存储到数据库
 * 4. 定时自动同步（默认每5分钟）
 * 
 * 同步原理：
 * - 首次同步：保存网卡计数器基线值
 * - 后续同步：计算当前计数器与上次的差值，得到增量流量
 * - 使用 SHA256 哈希去重，避免重复记录
 */

import crypto from 'crypto'
import fs from 'fs'
import { Client } from 'ssh2'  // SSH2 库用于远程服务器连接

// 导入依赖模块
import { parseAccessLogLine } from './accessLogAnalyzer.js'  // 日志解析器
import { insertTrafficLog } from './trafficRepository.js'    // 流量数据存储
import { loadRemoteNodes } from './nodeConfigService.js'     // 节点配置加载
import { writeAudit } from '../utils/auditLogger.js'         // 审计日志
import { db } from '../db/database.js'                       // 数据库连接

// 默认配置
const defaultLogPath = '/var/log/hysteria/access.log'   // 默认日志路径
const defaultTailLines = Number(process.env.HY2_LOG_TAIL_LINES || 5000)  // 默认读取行数

/**
 * 对字符串进行 shell 转义
 * 防止远程命令执行时出现命令注入问题
 */
function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`
}

/**
 * 构建 SSH 连接配置
 * 支持密码认证和密钥认证两种方式
 */
function getSshConfig(node) {
  // 获取密码：优先使用节点配置中的密码，其次使用环境变量
  const password = node.password || (node.passwordEnv ? process.env[node.passwordEnv] : undefined)
  
  const config = {
    host: node.host,                    // 服务器地址
    port: node.port || 22,              // SSH端口，默认22
    username: node.username || 'root',  // 用户名，默认root
    password,                           // 密码
    readyTimeout: Number(node.readyTimeout || 10000),  // 连接超时时间
    keepaliveInterval: 60000           // 心跳间隔
  }

  // 如果配置了私钥路径，则使用密钥认证
  if (node.privateKeyPath || node.privateKey) {
    config.privateKey = fs.readFileSync(node.privateKeyPath || node.privateKey)
  }

  return config
}

/**
 * 建立 SSH 连接
 * @param {Object} node - 节点配置对象
 * @returns {Promise<Client>} - SSH连接对象
 */
function connect(node) {
  return new Promise((resolve, reject) => {
    const conn = new Client()
    
    // 连接成功回调
    conn.on('ready', () => resolve(conn))
    
    // 连接失败回调
    conn.on('error', error => reject(new Error(`SSH connection failed: ${error.message}`)))
    
    // 开始连接
    conn.connect(getSshConfig(node))
  })
}

/**
 * 在远程服务器上执行命令
 * @param {Client} conn - SSH连接对象
 * @param {string} command - 要执行的命令
 * @param {number} timeoutMs - 超时时间（默认15秒）
 * @returns {Promise<string>} - 命令输出
 */
function exec(conn, command, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    conn.exec(command, (error, stream) => {
      if (error) {
        reject(error)
        return
      }

      let stdout = ''  // 标准输出
      let stderr = ''  // 错误输出
      let settled = false  // 是否已完成

      // 设置命令超时定时器
      const timer = setTimeout(() => {
        if (settled) return
        settled = true
        stream.close()
        reject(new Error(`Remote command timeout: ${command}`))
      }, timeoutMs)

      // 收集标准输出
      stream.on('data', chunk => {
        stdout += chunk.toString()
      })
      
      // 收集错误输出
      stream.stderr.on('data', chunk => {
        stderr += chunk.toString()
      })
      
      // 命令执行完成
      stream.on('close', code => {
        if (settled) return
        settled = true
        clearTimeout(timer)

        // 非零退出码表示命令执行失败
        if (code !== 0) {
          reject(new Error(stderr || `Remote command exited with code ${code}`))
          return
        }

        resolve(stdout)
      })
    })
  })
}

/**
 * 生成数据来源唯一标识
 * 使用 SHA256 哈希确保同一日志行生成相同的 key，用于去重
 */
function sourceKey(nodeId, line) {
  return crypto.createHash('sha256').update(`${nodeId}:${line}`).digest('hex')
}

/**
 * SQL 查询语句：获取同步状态
 */
const getSyncStateStmt = db.prepare(`
  SELECT state_value
  FROM sync_state
  WHERE node_id = ? AND state_key = ?
`)

/**
 * SQL 更新语句：保存同步状态
 * 使用 INSERT OR REPLACE 模式确保唯一性
 */
const setSyncStateStmt = db.prepare(`
  INSERT INTO sync_state (node_id, state_key, state_value, updated_at)
  VALUES (?, ?, ?, CURRENT_TIMESTAMP)
  ON CONFLICT(node_id, state_key) DO UPDATE SET
    state_value = excluded.state_value,
    updated_at = CURRENT_TIMESTAMP
`)

/**
 * 解析 /proc/net/dev 文件内容
 * 提取每个网卡的接收(rx)和发送(tx)字节数
 */
function parseNetDev(raw) {
  const counters = {}  // 存储每个网卡的计数器

  for (const line of raw.split(/\r?\n/)) {
    // 匹配格式：  eth0:  12345678  123  0  0  0  0  0  0  87654321  456  0  0  0  0  0  0
    const match = line.match(/^\s*([^:]+):\s*(.+)$/)
    if (!match) {
      continue
    }

    const name = match[1].trim()  // 网卡名称
    const parts = match[2].trim().split(/\s+/).map(Number)
    
    // 确保数据完整且排除回环接口(lo)
    if (parts.length < 16 || name === 'lo') {
      continue
    }

    // parts[0] = rx_bytes (接收字节数)
    // parts[8] = tx_bytes (发送字节数)
    counters[name] = {
      rx: parts[0] || 0,
      tx: parts[8] || 0
    }
  }

  return counters
}

/**
 * 同步服务类
 * 负责管理定时同步任务和执行具体同步操作
 */
class SyncService {
  constructor() {
    this.timer = null    // 定时任务定时器
    this.running = false // 当前是否正在同步
  }

  /**
   * 同步单个节点
   * 根据节点配置选择同步模式
   */
  async syncNode(node) {
    // netdev 模式：适用于单用户专用节点，读取网卡计数器
    if (node.syncMode === 'netdev') {
      return this.syncNodeNetdev(node)
    }

    // 默认模式：读取 hysteria access.log 日志
    const logPath = node.accessLogPath || node.logPath || defaultLogPath
    const tailLines = Number(node.logTailLines || defaultTailLines)
    const fetchedAt = new Date().toISOString()
    let conn

    try {
      // 建立 SSH 连接
      conn = await connect(node)
      
      // 读取日志文件末尾
      const command = `tail -n ${tailLines} ${shellQuote(logPath)}`
      const rawLog = await exec(conn, command, Number(node.commandTimeout || 20000))
      
      // 解析日志行
      const lines = rawLog.split(/\r?\n/).filter(Boolean)
      let inserted = 0
      let matched = 0

      // 逐行解析日志
      for (const line of lines) {
        // 从日志行中解析用户和流量信息
        const entry = parseAccessLogLine(line, {
          lineRegex: node.lineRegex,
          fallbackTimestamp: fetchedAt
        })

        if (!entry) {
          continue
        }

        matched += 1
        
        // 插入数据库（自动去重）
        const result = insertTrafficLog({
          nodeId: node.id || node.host,
          userName: entry.user,
          trafficUsage: entry.bytes,
          timestamp: entry.timestamp,
          sourceKey: sourceKey(node.id || node.host, line)
        })
        inserted += result.changes
      }

      // 记录审计日志
      writeAudit('sync_node_completed', {
        nodeId: node.id,
        host: node.host,
        logPath,
        scannedLines: lines.length,
        matched,
        inserted
      })

      return { nodeId: node.id, scannedLines: lines.length, matched, inserted }
      
    } catch (error) {
      // 记录失败日志
      writeAudit('sync_node_failed', {
        nodeId: node.id,
        host: node.host,
        logPath,
        error: error.message
      })
      return { nodeId: node.id, error: error.message }
      
    } finally {
      // 确保连接被关闭
      if (conn) {
        conn.end()
      }
    }
  }

  /**
   * 通过 netdev 模式同步节点流量
   * 读取 /proc/net/dev 获取网卡累计流量，计算增量
   */
  async syncNodeNetdev(node) {
    const nodeId = node.id || node.host
    const userName = node.assignedUserName || node.defaultUserName || node.hy2UserName
    let conn

    // 必须配置用户名映射
    if (!userName) {
      return {
        nodeId,
        error: 'netdev sync requires assignedUserName/defaultUserName/hy2UserName'
      }
    }

    try {
      // 建立 SSH 连接
      conn = await connect(node)
      
      // 读取网卡计数器
      const raw = await exec(conn, 'cat /proc/net/dev', Number(node.commandTimeout || 15000))
      const current = parseNetDev(raw)
      
      // 过滤要监控的网卡
      const include = Array.isArray(node.interfaces) && node.interfaces.length
        ? node.interfaces
        : Object.keys(current)

      const filtered = Object.fromEntries(
        include
          .filter(name => current[name])
          .map(name => [name, current[name]])
      )

      // 获取上次同步的计数器值
      const previousRaw = getSyncStateStmt.get(nodeId, 'netdevCounters')?.state_value
      
      // 保存当前计数器作为下次对比的基准
      setSyncStateStmt.run(nodeId, 'netdevCounters', JSON.stringify(filtered))

      // 首次同步：只保存基线，不插入数据
      if (!previousRaw) {
        writeAudit('sync_node_netdev_baseline_saved', {
          nodeId,
          host: node.host,
          interfaces: Object.keys(filtered),
          userName
        })
        return {
          nodeId,
          mode: 'netdev',
          baseline: true,
          inserted: 0,
          interfaces: Object.keys(filtered)
        }
      }

      // 计算增量：当前值 - 上次值
      const previous = JSON.parse(previousRaw)
      let delta = 0

      for (const [name, counter] of Object.entries(filtered)) {
        const old = previous[name]
        if (!old) {
          continue
        }

        // 计算接收和发送的增量（防止计数器回绕）
        delta += Math.max(counter.rx - old.rx, 0)
        delta += Math.max(counter.tx - old.tx, 0)
      }

      // 没有增量则不插入数据
      if (delta <= 0) {
        return {
          nodeId,
          mode: 'netdev',
          inserted: 0,
          deltaBytes: 0,
          interfaces: Object.keys(filtered)
        }
      }

      // 插入流量记录
      const timestamp = new Date().toISOString()
      const result = insertTrafficLog({
        nodeId,
        userName,
        trafficUsage: delta,
        timestamp,
        sourceKey: sourceKey(nodeId, `netdev:${timestamp}:${delta}`)
      })

      // 记录审计日志
      writeAudit('sync_node_netdev_completed', {
        nodeId,
        host: node.host,
        userName,
        deltaBytes: delta,
        inserted: result.changes,
        interfaces: Object.keys(filtered)
      })

      return {
        nodeId,
        mode: 'netdev',
        inserted: result.changes,
        deltaBytes: delta,
        interfaces: Object.keys(filtered)
      }
      
    } catch (error) {
      writeAudit('sync_node_netdev_failed', {
        nodeId,
        host: node.host,
        error: error.message
      })
      return { nodeId, mode: 'netdev', error: error.message }
      
    } finally {
      if (conn) {
        conn.end()
      }
    }
  }

  /**
   * 同步所有节点
   * 防止并发同步，确保同一时间只有一个同步任务在运行
   */
  async syncAll() {
    if (this.running) {
      return { skipped: true, reason: 'sync already running' }
    }

    this.running = true
    const nodes = loadRemoteNodes().filter(node => node.syncEnabled !== false)

    try {
      const results = []
      for (const node of nodes) {
        results.push(await this.syncNode(node))
      }
      return { syncedAt: new Date().toISOString(), results }
    } finally {
      this.running = false
    }
  }

  /**
   * 启动定时同步服务
   * 默认每5分钟同步一次，可通过环境变量 SYNC_INTERVAL_MS 调整
   */
  start() {
    if (this.timer) {
      return
    }

    const intervalMs = Number(process.env.SYNC_INTERVAL_MS || 5 * 60 * 1000)
    
    // 设置定时任务
    this.timer = setInterval(() => {
      this.syncAll().catch(error => {
        writeAudit('sync_all_failed', { error: error.message })
      })
    }, intervalMs)

    // 服务启动后延迟10秒执行首次同步
    setTimeout(() => {
      this.syncAll().catch(error => {
        writeAudit('sync_initial_failed', { error: error.message })
      })
    }, Number(process.env.SYNC_INITIAL_DELAY_MS || 10000))

    writeAudit('sync_service_started', { intervalMs })
  }

  /**
   * 停止定时同步服务
   */
  stop() {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }
}

// 导出单例实例
export default new SyncService()