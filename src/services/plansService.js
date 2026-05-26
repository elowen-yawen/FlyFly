import request from './request'

export const getPlans = () => {
  return request({
    url: '/plans',
    method: 'get'
  }).then(res => res.data)
}
