import axios from 'axios'

const baseURL = 'http://localhost:3000/api'

const service = axios.create({
  baseURL,
  timeout: 10000
})

service.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => Promise.reject(error)
)

service.interceptors.response.use(
  response => {
    const res = response.data
    if (res.success) {
      // 直接返回整个响应对象，包含所有字段
      return res
    }
    return Promise.reject(new Error(res.message || '请求失败'))
  },
  error => {
    const message = error?.response?.data?.message || error.message || '请求失败'
    console.error('请求错误:', error)
    return Promise.reject(new Error(message))
  }
)

export default service
