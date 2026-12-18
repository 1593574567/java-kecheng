import request from '@/utils/request'

// 查询当前配置给业务页面使用的实验室 AI 助手智能体
export function getLabAiAgent() {
  return request({
    url: '/lab/ai/agent',
    method: 'get'
  })
}

// 查询浮动智能助手使用的多智能体流程（用于抽屉中的“多智能体”快捷入口）
export function getLabAiFlow() {
  return request({
    url: '/lab/ai/flow',
    method: 'get'
  })
}

// 查询某个业务对象下的历史会话
export function listBizChatSession(clientId, agentId, bizType, bizId) {
  return request({
    url: '/ai-chat/list-biz-session/' + clientId + '/' + agentId,
    method: 'get',
    params: { bizType: bizType, bizId: bizId }
  })
}

// 创建新会话
export function createAiSession(clientId) {
  return request({
    url: '/ai-chat/create-session/' + clientId,
    method: 'post'
  })
}

// 查询会话历史消息
export function listAiChatMessage(sessionId, agentId, pageNum, pageSize) {
  return request({
    url: '/ai-chat/list-chat-message/' + sessionId + '/' + agentId,
    method: 'get',
    params: { pageNum: pageNum || 1, pageSize: pageSize || 50 }
  })
}
