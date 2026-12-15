import request from '@/utils/request'

// 查询实验室概览统计
export function getLabStats() {
  return request({
    url: '/lab/dashboard/stats',
    method: 'get'
  })
}
