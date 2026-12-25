<template>
  <el-drawer
    :visible.sync="visible"
    :with-header="false"
    size="620px"
    custom-class="lab-ai-drawer"
    :before-close="handleBeforeClose"
    append-to-body
  >
    <div class="lab-ai-wrap">
      <div class="lab-ai-header">
        <div class="lab-ai-title">
          <i class="el-icon-chat-dot-round"></i>
          <span>{{ agent.name || '实验室 AI 助手' }}</span>
          <el-tag v-if="bizLabel" size="mini" type="info" class="lab-ai-biz-tag" :title="bizLabel">
            {{ bizTypeName }}：{{ bizLabel }}
          </el-tag>
        </div>
        <div class="lab-ai-header-actions">
          <el-button
            v-if="flow.visitUrl"
            size="mini"
            icon="el-icon-connection"
            title="打开实验室业务多智能体流程"
            @click="openMultiAgent"
          >多智能体</el-button>
          <el-button
            size="mini"
            icon="el-icon-plus"
            :disabled="loading || !agent.id"
            @click="newSession"
          >新对话</el-button>
          <el-button size="mini" icon="el-icon-close" circle @click="closeDrawer"></el-button>
        </div>
      </div>

      <div v-if="agentLoading" class="lab-ai-placeholder">
        <i class="el-icon-loading"></i>
        <p>正在连接 AI 助手…</p>
      </div>

      <div v-else-if="!agent.id" class="lab-ai-placeholder lab-ai-config-tip">
        <i class="el-icon-warning-outline"></i>
        <h3>尚未配置实验室 AI 助手</h3>
        <p>请管理员先在【AI 工具箱 → 模型管理】配置一个大模型，再在【AI 工具箱 → 智能体】创建并启用名为“实验室设备助手”的智能体（origin 类型，绑定 lab_tool、知识库和技能）。</p>
        <p class="lab-ai-config-sub">也可以在【系统管理 → 参数设置】修改 <code>lab.ai.agent.name</code> 指定智能体名称，或通过 <code>lab.ai.agent.id</code> 指定智能体 ID。</p>
        <el-button v-if="canManageAi" type="primary" size="small" @click="goAgentConfig">去配置智能体</el-button>
        <el-button size="small" @click="init">重新加载</el-button>
      </div>

      <template v-else>
        <div ref="messagesRef" class="lab-ai-messages">
          <div v-if="messages.length === 0 && !loadingHistory" class="lab-ai-welcome">
            <div class="lab-ai-welcome-icon"><i class="el-icon-chat-line-round"></i></div>
            <h3>{{ welcomeTitle }}</h3>
            <p>{{ welcomeDesc }}</p>
            <div class="lab-ai-quick">
              <el-button v-for="q in quickQuestions" :key="q" size="mini" @click="quickAsk(q)">{{ q }}</el-button>
            </div>
          </div>
          <div v-if="loadingHistory" class="lab-ai-history-loading">
            <i class="el-icon-loading"></i> 加载历史会话…
          </div>
          <div
            v-for="(msg, idx) in messages"
            :key="msg._id || idx"
            class="lab-ai-message"
            :class="msg.role === 'user' ? 'lab-ai-from-user' : 'lab-ai-from-ai'"
          >
            <div class="lab-ai-avatar">{{ msg.role === 'user' ? '我' : 'AI' }}</div>
            <div class="lab-ai-message-body">
              <div class="lab-ai-message-role">{{ msg.role === 'user' ? '我' : (agent.name || 'AI 助手') }}</div>
              <details v-if="hasThink(msg.content)" class="lab-ai-think" :open="msg.loading">
                <summary>深度思考</summary>
                <pre>{{ thinkContent(msg.content) }}</pre>
              </details>
              <div v-if="msg.role === 'user'" class="lab-ai-bubble lab-ai-user-bubble">{{ msg.content }}</div>
              <div v-else class="lab-ai-bubble lab-ai-ai-bubble" v-html="renderMarkdown(msg.content)"></div>
              <div v-if="msg.loading && !outputContent(msg.content)" class="lab-ai-typing">
                <span></span><span></span><span></span>
              </div>
              <div v-if="msg.role === 'assistant' && msg.currentToolCall" class="lab-ai-tool-running">
                <i class="el-icon-loading"></i> 正在调用工具：{{ msg.currentToolCall.toolName }}
              </div>
              <div v-if="msg.role === 'assistant' && msg.toolCalledList && msg.toolCalledList.length" class="lab-ai-tool-list">
                <div v-for="(tool, ti) in msg.toolCalledList" :key="ti" class="lab-ai-tool-item">
                  <div class="lab-ai-tool-name"><i class="el-icon-s-tools"></i> {{ tool.toolName || '工具调用' }}</div>
                  <pre>{{ tool.toolInvokeResult }}</pre>
                </div>
              </div>
              <details v-if="msg.role === 'assistant' && msg.retrievedList && msg.retrievedList.length" class="lab-ai-refs">
                <summary>参考资料 ({{ msg.retrievedList.length }})</summary>
                <div v-for="(ref, ri) in msg.retrievedList" :key="ri" class="lab-ai-ref-item">
                  <div class="lab-ai-ref-name">{{ ref.fileName || ref.url || ('知识库片段 ' + (ri + 1)) }}</div>
                  <div class="lab-ai-ref-text">{{ ref.text }}</div>
                </div>
              </details>
            </div>
          </div>
        </div>

        <div class="lab-ai-input-area">
          <el-input
            v-model="inputText"
            type="textarea"
            :rows="3"
            resize="none"
            :disabled="loading"
            :placeholder="inputPlaceholder"
            @keydown.native="handleKeydown"
          />
          <div class="lab-ai-input-footer">
            <div class="lab-ai-input-left">
              <span class="lab-ai-input-tip">Enter 发送，Shift + Enter 换行</span>
              <span v-if="agent.webSearch" class="lab-ai-websearch">
                <el-switch v-model="webSearch" :disabled="loading" active-text="联网搜索" />
              </span>
            </div>
            <el-button type="primary" size="small" :loading="loading" :disabled="!inputText.trim()" @click="sendMessage">发送</el-button>
          </div>
        </div>
      </template>
    </div>
  </el-drawer>
</template>

<script>
import MarkdownIt from 'markdown-it'
import { nanoid } from 'nanoid'
import { getLabAiAgent, getLabAiFlow, listBizChatSession, createAiSession, listAiChatMessage } from '@/api/lab/ai'
import { getToken } from '@/utils/auth'

const THINK_START = '<' + 'think' + '>'
const THINK_END = '<' + '/think' + '>'

const md = new MarkdownIt({
  html: false,
  breaks: true,
  linkify: true
})

const BIZ_TYPE_NAMES = {
  device: '设备台账',
  borrow: '借用申请',
  repair: '维修工单',
  consumable: '耗材库存'
}

const QUICK_QUESTIONS = {
  device: ['这个设备现在能借吗？', '这个设备有哪些常见故障？', '帮我为这个设备创建报修单'],
  borrow: ['这个借用申请现在什么状态？', '这个设备现在还能借吗？', '我还需要做什么才能归还？'],
  repair: ['这个维修工单现在什么状态？', '这个故障可能是什么原因？', '下一步该谁处理？'],
  consumable: ['这个耗材库存还够吗？', '需要补货吗？', '有哪些使用注意事项？']
}

const GLOBAL_QUICK_QUESTIONS = [
  '现在有哪些设备在库？',
  '有哪些逾期借用？',
  '哪些耗材需要补货？',
  '查一下乙醇的安全信息'
]

export default {
  name: 'LabAiAssistant',
  data() {
    return {
      visible: false,
      agent: {},
      flow: {},
      agentLoading: false,
      bizType: '',
      bizId: '',
      bizLabel: '',
      clientId: '',
      sessionId: '',
      messages: [],
      inputText: '',
      loading: false,
      loadingHistory: false,
      webSearch: false,
      streamController: null
    }
  },
  computed: {
    bizTypeName() {
      return BIZ_TYPE_NAMES[this.bizType] || '业务对象'
    },
    hasBizContext() {
      return !!(this.bizType && this.bizId)
    },
    welcomeTitle() {
      return this.hasBizContext ? ('我可以帮你处理当前' + this.bizTypeName) : '我是实验室智能助手'
    },
    welcomeDesc() {
      return this.hasBizContext
        ? '我会基于业务数据库回答，涉及写操作时会调用工具。'
        : '我可以查询设备、借用、维修、耗材和化学品安全信息，并按权限帮你办理业务。'
    },
    inputPlaceholder() {
      return this.hasBizContext
        ? '针对当前业务对象提问，例如：这个设备现在能借吗？'
        : '输入你的问题，例如：现在有哪些设备在库？'
    },
    quickQuestions() {
      return this.hasBizContext
        ? (QUICK_QUESTIONS[this.bizType] || ['我能帮你做什么？'])
        : GLOBAL_QUICK_QUESTIONS
    },
    canManageAi() {
      const permissions = (this.$store && this.$store.getters.permissions) || []
      return permissions.includes('*:*:*') || permissions.includes('ai:agent:list')
    }
  },
  beforeDestroy() {
    this.abortStream()
  },
  methods: {
    /** 供业务页面调用：打开助手并绑定当前业务对象 */
    open(context) {
      const ctx = context || {}
      this.bizType = ctx.bizType || ''
      this.bizId = String(ctx.bizId == null ? '' : ctx.bizId)
      this.bizLabel = ctx.bizLabel || ''
      this.inputText = ''
      this.webSearch = false
      this.visible = true
      this.init()
    },
    /** 全局浮动入口使用：不绑定业务对象，按当前账号权限直接对话 */
    openGlobal() {
      this.open({})
    },
    init() {
      this.abortStream()
      this.messages = []
      this.sessionId = ''
      this.agent = {}
      this.flow = {}
      this.agentLoading = true
      this.loading = false
      this.loadingHistory = false
      this.ensureClientId()
      getLabAiAgent().then(res => {
        this.agent = (res && res.data) || {}
        this.agentLoading = false
        if (!this.agent.id) {
          return
        }
        if (!this.bizType || !this.bizId) {
          this.sessionId = ''
          return
        }
        return this.loadLastSession()
      }).catch(err => {
        this.agentLoading = false
        this.agent = {}
        this.$message.error((err && err.message) || '加载 AI 助手失败')
      })
      getLabAiFlow().then(res => {
        this.flow = (res && res.data) || {}
      }).catch(() => {
        this.flow = {}
      })
    },
    ensureClientId() {
      let clientId = localStorage.getItem('chat-clientId')
      if (!clientId) {
        clientId = nanoid()
        localStorage.setItem('chat-clientId', clientId)
      }
      this.clientId = clientId
    },
    loadLastSession() {
      this.loadingHistory = true
      return listBizChatSession(this.clientId, this.agent.id, this.bizType, this.bizId).then(res => {
        const list = (res && res.data) || []
        if (list.length > 0) {
          this.sessionId = list[0].sessionId
          return this.loadHistory()
        }
      }).catch(() => {
      }).finally(() => {
        this.loadingHistory = false
      })
    },
    loadHistory() {
      if (!this.sessionId || !this.agent.id) {
        return
      }
      return listAiChatMessage(this.sessionId, this.agent.id, 1, 50).then(res => {
        const rows = (res && res.rows) || []
        this.messages = rows
          .filter(item => item.role === 'user' || item.role === 'assistant')
          .reverse()
          .map(item => ({
            _id: 'h-' + (item.id || Math.random()),
            role: item.role,
            content: item.content || '',
            retrievedList: item.retrievedList || [],
            toolCalledList: item.toolCalledList || [],
            currentToolCall: null,
            loading: false
          }))
        this.scrollToBottom()
      }).catch(() => {
      })
    },
    newSession() {
      if (this.loading) {
        return
      }
      createAiSession(this.clientId).then(res => {
        this.sessionId = (res && res.data) || ''
        this.messages = []
        this.inputText = ''
      }).catch(err => {
        this.$message.error((err && err.message) || '创建会话失败')
      })
    },
    quickAsk(question) {
      if (this.loading) {
        return
      }
      this.inputText = question
      this.sendMessage()
    },
    handleKeydown(event) {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault()
        this.sendMessage()
      }
    },
    sendMessage() {
      const content = this.inputText.trim()
      if (!content || this.loading || !this.agent.id) {
        return
      }
      this.inputText = ''
      this.messages.push({
        _id: 'u-' + Date.now(),
        role: 'user',
        content: content,
        loading: false
      })
      const aiMessage = {
        _id: 'a-' + Date.now(),
        role: 'assistant',
        content: '',
        loading: true,
        retrievedList: [],
        currentToolCall: null,
        toolCalledList: [],
        createTime: new Date().toISOString()
      }
      this.messages.push(aiMessage)
      this.loading = true
      this.scrollToBottom()

      ;(async () => {
        try {
          if (!this.sessionId) {
            const sessionRes = await createAiSession(this.clientId)
            this.sessionId = (sessionRes && sessionRes.data) || ''
          }
          await this.streamAnswer(content, aiMessage)
        } catch (err) {
          if (err && err.name !== 'AbortError') {
            aiMessage.content = aiMessage.content || ('⚠️ ' + ((err && err.message) || 'AI 请求失败'))
          }
        } finally {
          aiMessage.loading = false
          this.loading = false
          this.scrollToBottom()
        }
      })()
    },
    async streamAnswer(content, aiMessage) {
      this.streamController = new AbortController()
      const chatApi = process.env.VUE_APP_BASE_API + '/ai-chat'
      try {
        const response = await fetch(chatApi, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + getToken()
          },
          body: JSON.stringify({
            prompt: content,
            agentId: this.agent.id,
            clientId: this.clientId,
            sessionId: this.sessionId,
            attachmentIds: [],
            webSearch: this.webSearch,
            bizType: this.bizType,
            bizId: this.bizId,
            bizLabel: this.bizLabel
          }),
          signal: this.streamController.signal
        })

        const contentType = response.headers.get('content-type') || ''
        if (!response.ok || !contentType.includes('text/event-stream')) {
          let errorMsg = '请求失败（HTTP ' + response.status + '）'
          try {
            const text = await response.text()
            const errorJson = JSON.parse(text)
            if (errorJson && errorJson.msg) {
              errorMsg = errorJson.msg
            }
          } catch (ignore) {
          }
          aiMessage.content = '⚠️ ' + errorMsg
          return
        }

        const reader = response.body.getReader()
        const decoder = new TextDecoder('utf-8')
        let buffer = ''
        while (true) {
          const { done, value } = await reader.read()
          if (done) {
            break
          }
          buffer += decoder.decode(value, { stream: true })
          let idx
          while ((idx = buffer.indexOf('\n')) !== -1) {
            const line = buffer.slice(0, idx).trim()
            buffer = buffer.slice(idx + 1)
            if (!line || !line.startsWith('data:')) {
              continue
            }
            const jsonRaw = line.replace(/^data:\s*/, '').trim()
            if (!jsonRaw || jsonRaw === '[DONE]') {
              continue
            }
            try {
              const event = JSON.parse(jsonRaw)
              if (event.msg) {
                aiMessage.content += event.msg
              } else if (event.retrieved) {
                aiMessage.retrievedList = event.retrieved
              } else if (event.tool_call) {
                aiMessage.currentToolCall = event.tool_call
              } else if (event.tool_called) {
                aiMessage.toolCalledList.push(event.tool_called)
                aiMessage.currentToolCall = null
              } else if (event.error) {
                const errorText = typeof event.error === 'string' ? event.error : (event.error.message || '服务异常')
                aiMessage.content += '\n\n⚠️ ' + errorText
              }
              this.scrollToBottom()
            } catch (parseError) {
              console.error('SSE JSON 解析失败', jsonRaw, parseError)
            }
          }
        }
      } finally {
        this.streamController = null
      }
    },
    abortStream() {
      if (this.streamController) {
        this.streamController.abort()
        this.streamController = null
      }
      this.loading = false
    },
    closeDrawer() {
      this.abortStream()
      this.visible = false
    },
    handleBeforeClose(done) {
      this.abortStream()
      done()
    },
    goAgentConfig() {
      this.visible = false
      this.$router.push('/ai/agent')
    },
    openMultiAgent() {
      if (this.flow && this.flow.visitUrl) {
        window.open(this.flow.visitUrl, '_blank')
      }
    },
    scrollToBottom() {
      this.$nextTick(() => {
        const el = this.$refs.messagesRef
        if (el) {
          el.scrollTop = el.scrollHeight
        }
      })
    },
    hasThink(content) {
      return !!content && content.indexOf(THINK_START) !== -1
    },
    thinkContent(content) {
      if (!content) {
        return ''
      }
      const startIdx = content.indexOf(THINK_START)
      if (startIdx === -1) {
        return ''
      }
      const contentStart = startIdx + THINK_START.length
      const endIdx = content.indexOf(THINK_END)
      return endIdx === -1 ? content.substring(contentStart) : content.substring(contentStart, endIdx)
    },
    outputContent(content) {
      if (!content) {
        return ''
      }
      const endIdx = content.indexOf(THINK_END)
      if (endIdx !== -1) {
        return content.substring(endIdx + THINK_END.length)
      }
      if (content.indexOf(THINK_START) !== -1) {
        return ''
      }
      return content
    },
    renderMarkdown(content) {
      return md.render(this.outputContent(content))
    }
  }
}
</script>

<style>
.lab-ai-drawer .el-drawer__body {
  padding: 0;
  height: 100%;
  overflow: hidden;
}
.lab-ai-wrap {
  height: 100%;
  display: flex;
  flex-direction: column;
  color: #303133;
  font-size: 14px;
}
.lab-ai-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid #ebeef5;
  background: #fafafa;
}
.lab-ai-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  min-width: 0;
  flex: 1;
}
.lab-ai-title > i {
  font-size: 20px;
  color: #409eff;
}
.lab-ai-biz-tag {
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lab-ai-header-actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}
.lab-ai-placeholder {
  padding: 40px 24px;
  text-align: center;
  color: #606266;
}
.lab-ai-placeholder > i {
  font-size: 40px;
  color: #409eff;
}
.lab-ai-placeholder h3 {
  margin: 14px 0 8px;
}
.lab-ai-config-tip > i {
  color: #e6a23c;
}
.lab-ai-config-tip p {
  line-height: 1.8;
  color: #606266;
}
.lab-ai-config-sub {
  color: #909399 !important;
  font-size: 13px;
}
.lab-ai-messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  background: #f5f7fa;
}
.lab-ai-welcome {
  text-align: center;
  color: #606266;
  margin-top: 60px;
}
.lab-ai-welcome-icon {
  font-size: 48px;
  color: #409eff;
}
.lab-ai-welcome h3 {
  margin: 16px 0 8px;
}
.lab-ai-quick {
  margin-top: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
}
.lab-ai-quick .el-button {
  margin-left: 0 !important;
}
.lab-ai-history-loading {
  text-align: center;
  color: #909399;
  padding: 8px;
}
.lab-ai-message {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;
}
.lab-ai-from-user {
  flex-direction: row-reverse;
}
.lab-ai-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #409eff;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  flex-shrink: 0;
}
.lab-ai-from-user .lab-ai-avatar {
  background: #67c23a;
}
.lab-ai-message-body {
  max-width: 78%;
  display: flex;
  flex-direction: column;
}
.lab-ai-from-user .lab-ai-message-body {
  align-items: flex-end;
}
.lab-ai-message-role {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}
.lab-ai-bubble {
  padding: 10px 12px;
  border-radius: 8px;
  line-height: 1.7;
  word-break: break-word;
}
.lab-ai-user-bubble {
  background: #409eff;
  color: #fff;
  white-space: pre-wrap;
}
.lab-ai-ai-bubble {
  background: #fff;
  border: 1px solid #ebeef5;
}
.lab-ai-ai-bubble p {
  margin: 6px 0;
}
.lab-ai-ai-bubble pre {
  background: #f5f7fa;
  padding: 10px;
  border-radius: 4px;
  overflow-x: auto;
}
.lab-ai-ai-bubble table {
  border-collapse: collapse;
}
.lab-ai-ai-bubble th,
.lab-ai-ai-bubble td {
  border: 1px solid #ebeef5;
  padding: 4px 8px;
}
.lab-ai-typing {
  display: inline-flex;
  gap: 4px;
  padding: 8px 0;
}
.lab-ai-typing span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #c0c4cc;
  animation: labAiTyping 1.2s infinite ease-in-out;
}
.lab-ai-typing span:nth-child(2) {
  animation-delay: 0.2s;
}
.lab-ai-typing span:nth-child(3) {
  animation-delay: 0.4s;
}
@keyframes labAiTyping {
  0%, 80%, 100% { opacity: 0.3; }
  40% { opacity: 1; }
}
.lab-ai-think {
  background: #f4f4f5;
  border-radius: 4px;
  padding: 6px 10px;
  margin-bottom: 6px;
  font-size: 12px;
  color: #606266;
  max-width: 100%;
}
.lab-ai-think pre {
  white-space: pre-wrap;
  margin: 6px 0 0;
  font-family: inherit;
}
.lab-ai-tool-running {
  color: #409eff;
  font-size: 12px;
  margin-top: 6px;
}
.lab-ai-tool-list {
  margin-top: 8px;
  width: 100%;
}
.lab-ai-tool-item {
  background: #ecf5ff;
  border: 1px solid #d9ecff;
  border-radius: 4px;
  padding: 6px 10px;
  margin-bottom: 6px;
  font-size: 12px;
}
.lab-ai-tool-name {
  font-weight: 600;
  color: #409eff;
  margin-bottom: 4px;
}
.lab-ai-tool-item pre {
  white-space: pre-wrap;
  word-break: break-all;
  margin: 0;
  max-height: 160px;
  overflow-y: auto;
  font-family: Consolas, Monaco, monospace;
}
.lab-ai-refs {
  margin-top: 8px;
  font-size: 12px;
  color: #606266;
  width: 100%;
}
.lab-ai-refs summary {
  cursor: pointer;
  color: #409eff;
}
.lab-ai-ref-item {
  background: #f5f7fa;
  border-radius: 4px;
  padding: 6px 8px;
  margin-top: 6px;
}
.lab-ai-ref-name {
  font-weight: 600;
  margin-bottom: 4px;
}
.lab-ai-ref-text {
  white-space: pre-wrap;
  max-height: 120px;
  overflow-y: auto;
}
.lab-ai-input-area {
  padding: 12px 14px;
  border-top: 1px solid #ebeef5;
  background: #fff;
}
.lab-ai-input-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
}
.lab-ai-input-left {
  display: flex;
  align-items: center;
  gap: 14px;
}
.lab-ai-websearch {
  display: inline-flex;
  align-items: center;
}
.lab-ai-input-tip {
  font-size: 12px;
  color: #909399;
}

@media (max-width: 768px) {
  .lab-ai-drawer {
    width: 100% !important;
  }
  .lab-ai-header {
    padding: 10px 12px;
  }
  .lab-ai-title {
    gap: 6px;
    font-size: 14px;
  }
  .lab-ai-biz-tag {
    display: none;
  }
  .lab-ai-messages {
    padding: 12px;
  }
  .lab-ai-message-body {
    max-width: 86%;
  }
  .lab-ai-input-area {
    padding: 10px 12px;
  }
  .lab-ai-input-tip {
    display: none;
  }
}
</style>
