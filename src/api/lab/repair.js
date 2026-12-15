import request from '@/utils/request'

// 查询维修工单列表
export function listRepair(query) {
  return request({
    url: '/lab/repair/list',
    method: 'get',
    params: query
  })
}

// 查询维修工单详细
export function getRepair(repairId) {
  return request({
    url: '/lab/repair/' + repairId,
    method: 'get'
  })
}

// 新增维修工单
export function addRepair(data) {
  return request({
    url: '/lab/repair',
    method: 'post',
    data: data
  })
}

// 修改维修工单
export function updateRepair(data) {
  return request({
    url: '/lab/repair',
    method: 'put',
    data: data
  })
}

// 删除维修工单
export function delRepair(repairIds) {
  return request({
    url: '/lab/repair/' + repairIds,
    method: 'delete'
  })
}

// 派单
export function assignRepair(repairId, assignee) {
  return request({
    url: '/lab/repair/assign/' + repairId,
    method: 'put',
    params: { assignee: assignee }
  })
}

// 完成维修
export function finishRepair(repairId, repairResult) {
  return request({
    url: '/lab/repair/finish/' + repairId,
    method: 'put',
    params: { repairResult: repairResult }
  })
}

// 验收
export function acceptRepair(repairId, accepted, acceptRemark) {
  return request({
    url: '/lab/repair/accept/' + repairId,
    method: 'put',
    params: { accepted: accepted, acceptRemark: acceptRemark }
  })
}

// 取消工单
export function cancelRepair(repairId) {
  return request({
    url: '/lab/repair/cancel/' + repairId,
    method: 'put'
  })
}
