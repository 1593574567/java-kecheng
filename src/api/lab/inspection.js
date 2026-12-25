import request from '@/utils/request'

// 查询设备巡检记录列表
export function listInspection(query) {
  return request({
    url: '/lab/inspection/list',
    method: 'get',
    params: query
  })
}

// 查询设备巡检记录详细
export function getInspection(inspectionId) {
  return request({
    url: '/lab/inspection/' + inspectionId,
    method: 'get'
  })
}

// 新增设备巡检记录
export function addInspection(data) {
  return request({
    url: '/lab/inspection',
    method: 'post',
    data: data
  })
}

// 修改设备巡检记录
export function updateInspection(data) {
  return request({
    url: '/lab/inspection',
    method: 'put',
    data: data
  })
}

// 删除设备巡检记录
export function delInspection(inspectionIds) {
  return request({
    url: '/lab/inspection/' + inspectionIds,
    method: 'delete'
  })
}

// 处理异常巡检记录
export function handleInspection(inspectionId, handleRemark) {
  return request({
    url: '/lab/inspection/handle/' + inspectionId,
    method: 'put',
    params: { handleRemark: handleRemark }
  })
}
