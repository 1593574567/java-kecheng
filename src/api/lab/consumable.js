import request from '@/utils/request'

// 查询耗材库存列表
export function listConsumable(query) {
  return request({
    url: '/lab/consumable/list',
    method: 'get',
    params: query
  })
}

// 查询耗材库存详细
export function getConsumable(consumableId) {
  return request({
    url: '/lab/consumable/' + consumableId,
    method: 'get'
  })
}

// 新增耗材
export function addConsumable(data) {
  return request({
    url: '/lab/consumable',
    method: 'post',
    data: data
  })
}

// 修改耗材
export function updateConsumable(data) {
  return request({
    url: '/lab/consumable',
    method: 'put',
    data: data
  })
}

// 删除耗材
export function delConsumable(consumableIds) {
  return request({
    url: '/lab/consumable/' + consumableIds,
    method: 'delete'
  })
}

// 入库
export function stockIn(consumableId, quantity, remark) {
  return request({
    url: '/lab/consumable/in/' + consumableId,
    method: 'post',
    params: { quantity: quantity, remark: remark }
  })
}

// 出库
export function stockOut(consumableId, quantity, remark) {
  return request({
    url: '/lab/consumable/out/' + consumableId,
    method: 'post',
    params: { quantity: quantity, remark: remark }
  })
}

// 查询出入库记录
export function listConsumableRecords(query) {
  return request({
    url: '/lab/consumable/records',
    method: 'get',
    params: query
  })
}
