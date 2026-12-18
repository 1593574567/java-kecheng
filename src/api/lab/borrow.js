import request from '@/utils/request'

// 查询借用申请列表
export function listBorrow(query) {
  return request({
    url: '/lab/borrow/list',
    method: 'get',
    params: query
  })
}

// 查询逾期未归还的借用申请
export function listOverdueBorrow(query) {
  return request({
    url: '/lab/borrow/overdue',
    method: 'get',
    params: query
  })
}

// 查询借用申请详细
export function getBorrow(borrowId) {
  return request({
    url: '/lab/borrow/' + borrowId,
    method: 'get'
  })
}

// 新增借用申请
export function addBorrow(data) {
  return request({
    url: '/lab/borrow',
    method: 'post',
    data: data
  })
}

// 修改借用申请
export function updateBorrow(data) {
  return request({
    url: '/lab/borrow',
    method: 'put',
    data: data
  })
}

// 删除借用申请
export function delBorrow(borrowIds) {
  return request({
    url: '/lab/borrow/' + borrowIds,
    method: 'delete'
  })
}

// 审批借用申请
export function approveBorrow(borrowId, approved, approveRemark) {
  return request({
    url: '/lab/borrow/approve/' + borrowId,
    method: 'put',
    params: { approved: approved, approveRemark: approveRemark }
  })
}

// 办理借出
export function issueBorrow(borrowId) {
  return request({
    url: '/lab/borrow/issue/' + borrowId,
    method: 'put'
  })
}

// 归还登记
export function returnBorrow(borrowId) {
  return request({
    url: '/lab/borrow/return/' + borrowId,
    method: 'put'
  })
}

// 取消申请
export function cancelBorrow(borrowId) {
  return request({
    url: '/lab/borrow/cancel/' + borrowId,
    method: 'put'
  })
}
