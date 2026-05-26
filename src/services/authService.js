import api from './api'

export const login = (username, password) => {
  return api.login(username, password)
}

export const register = (username, password, email) => {
  return Promise.reject(new Error('Registration API is not enabled in the production auth contract'))
}
