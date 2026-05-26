import api from './api'

export const getTrafficData = () => {
  return api.getTrafficData()
}

export const getTraffic = async () => {
  const data = await api.getTrafficData()
  return data.raw
}

export const getDailyTraffic = async () => {
  const data = await api.getTrafficData()
  return data.dailyTraffic
}

export const getMonthlyTraffic = async () => {
  const data = await api.getTrafficData()
  return data.monthlyTraffic
}

export const getSubscription = async () => {
  const data = await api.getTrafficData()
  return data.subscription
}
