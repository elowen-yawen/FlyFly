/**
 * 前端 API 服务封装
 * 
 * 基于 axios 封装的 HTTP 请求服务，提供：
 * 1. 请求拦截器：自动添加 JWT token
 * 2. 响应拦截器：统一错误处理和数据格式转换
 * 3. 业务接口封装：登录、流量数据获取、手动同步
 * 
 * 所有接口返回的数据都经过统一处理，便于前端使用
 */

import axios from 'axios'

/**
 * 创建 axios 实例
 * - baseURL: 默认指向 /api，由 Vite 代理转发到后端
 * - timeout: 请求超时时间 15秒
 */
const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000
})

/**
 * 请求拦截器
 * 在每个请求发送前自动添加 Authorization header
 * token 从 localStorage 中获取
 */
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/**
 * 响应拦截器
 * 统一处理响应数据和错误
 */
client.interceptors.response.use(
  // 成功响应：直接返回响应数据
  response => response.data,
  
  // 错误处理：根据不同状态码给出友好提示
  error => {
    const status = error?.response?.status
    let message = error?.response?.data?.message || error.message || '请求失败'

    // 根据状态码定制错误消息
    if (status === 400 || status === 401) {
      message = '账号或密码错误'
    } else if (status === 404) {
      message = '接口不存在，请确认后端服务已启动'
    } else if (status >= 500) {
      message = '后端服务异常，请稍后重试'
    } else if (error.code === 'ECONNABORTED') {
      message = '请求超时，请检查网络或后端服务'
    } else if (!error.response) {
      message = '网络错误，请确认后端服务是否启动'
    }

    return Promise.reject(new Error(message))
  }
)

/**
 * 字节转兆字节 (MB)
 * @param {number} bytes - 字节数
 * @returns {number} - 兆字节数（四舍五入）
 */
function bytesToMb(bytes) {
  return Math.round(Number(bytes || 0) / 1024 / 1024)
}

/**
 * API 接口封装对象
 */
export const api = {
  /**
   * 用户登录
   * @param {string} username - 用户名
   * @param {string} password - 密码
   * @returns {Object} - 包含用户信息和 token
   */
  async login(username, password) {
    const response = await client.post('/auth/login', { username, password })
    return response.data
  },

  /**
   * 获取流量数据报告
   * @param {string} month - 指定月份（可选，格式：YYYY-MM）
   * @returns {Object} - 处理后的流量数据对象
   */
  async getTrafficData(month) {
    const response = await client.get('/user/traffic', {
      params: month ? { month } : {}
    })
    const data = response.data

    // 将原始数据转换为前端友好的格式
    return {
      raw: data,  // 原始数据（用于调试）
      subscription: {
        usedTraffic: bytesToMb(data.totalBytes),  // 已使用流量（MB）
        totalTraffic: Math.max(bytesToMb(data.totalBytes) * 2, 10000),  // 总流量（MB）
        subscriptionLink: ''  // 订阅链接
      },
      dailyTraffic: data.daily.map(item => ({
        date: item.date.slice(5),  // 提取日期（去掉年份）
        usage: bytesToMb(item.bytes)  // 每日流量（MB）
      })),
      monthlyTraffic: data.monthly.map(item => ({
        month: item.month,  // 月份
        usage: bytesToMb(item.bytes)  // 每月流量（MB）
      }))
    }
  },

  /**
   * 手动触发数据同步
   * 立即从 HY2 服务器同步最新流量数据
   * @returns {Object} - 同步结果
   */
  async runSync() {
    const response = await client.post('/sync/run')
    return response.data
  }
}

export default api