<template>
  <div class="app-container home">
    <div v-loading="loading">
      <!-- 欢迎横幅 -->
      <div class="hero">
        <div class="hero-left">
          <div class="hero-kicker"><i class="el-icon-office-building"></i> 实验室管理平台</div>
          <h1 class="hero-title">实验室设备借用与维修管理系统</h1>
          <p class="hero-desc">设备台账、借用审批、维修工单、耗材库存全流程管理，AI 智能助手随时辅助查询与办理业务。</p>
          <div class="hero-actions">
            <el-button v-if="hasPermi('lab:borrow:list')" type="primary" size="small" icon="el-icon-plus" @click="go('/lab/borrow')">借用管理</el-button>
            <el-button v-if="hasPermi('lab:repair:list')" size="small" icon="el-icon-s-tools" @click="go('/lab/repair')">维修工单</el-button>
            <el-button v-if="hasPermi('lab:dashboard:list')" size="small" icon="el-icon-data-analysis" @click="go('/lab/dashboard')">实验室概览</el-button>
            <el-button size="small" icon="el-icon-refresh" :loading="loading" @click="loadData">刷新数据</el-button>
          </div>
        </div>
        <div class="hero-right">
          <div class="hero-user">{{ greeting }}，{{ displayName }}</div>
          <div class="hero-date">{{ todayText }}</div>
          <div class="hero-roles">
            <el-tag v-for="role in roleTags" :key="role" size="mini" effect="dark" class="hero-role-tag">{{ role }}</el-tag>
          </div>
        </div>
      </div>

      <!-- 风险提示 -->
      <el-alert
        v-if="!hasPermi('lab:dashboard:list')"
        type="info"
        :closable="false"
        show-icon
        title="当前账号没有实验室概览权限，统计信息暂不可用；仍可通过下方业务入口访问已授权的功能。"
        class="home-alert"
      />
      <el-alert
        v-else-if="stats.overdueBorrow > 0"
        type="warning"
        :closable="false"
        show-icon
        :title="'当前有 ' + stats.overdueBorrow + ' 条借用已逾期未归还，请及时处理。'"
        class="home-alert"
      />

      <!-- 核心数据 -->
      <div v-if="hasPermi('lab:dashboard:list')" class="section">
        <div class="section-head">
          <div>
            <span class="section-title">核心数据</span>
            <span class="section-sub">实时统计</span>
          </div>
          <el-button type="text" @click="go('/lab/dashboard')">查看完整概览<i class="el-icon-arrow-right"></i></el-button>
        </div>
        <el-row :gutter="16">
          <el-col v-for="card in statCards" :key="card.title" :xs="12" :sm="8" :md="4">
            <el-card
              shadow="hover"
              class="stat-card"
              :body-style="{ padding: '18px 16px' }"
              @click.native="go(card.path)"
            >
              <div class="stat-inner">
                <div class="stat-icon" :style="{ color: card.color, background: card.bg }">
                  <i :class="card.icon"></i>
                </div>
                <div class="stat-info">
                  <div class="stat-title">{{ card.title }}</div>
                  <div class="stat-value" :style="{ color: card.color }">{{ card.value }}</div>
                  <div class="stat-desc" :title="card.desc">{{ card.desc }}</div>
                </div>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </div>

      <!-- 业务模块 -->
      <div class="section">
        <div class="section-head">
          <div>
            <span class="section-title">业务模块</span>
            <span class="section-sub">实验室核心流程</span>
          </div>
        </div>
        <div class="module-grid">
          <div
            v-for="m in visibleModules"
            :key="m.path"
            class="module-card"
            @click="go(m.path)"
          >
            <div class="module-icon" :style="{ color: m.color, background: m.bg }">
              <i :class="m.icon"></i>
            </div>
            <div class="module-body">
              <div class="module-title">{{ m.title }}</div>
              <div class="module-desc">{{ m.desc }}</div>
            </div>
            <i class="el-icon-arrow-right module-arrow"></i>
          </div>
        </div>
      </div>

      <!-- 待处理事项 + AI 助手 -->
      <el-row :gutter="16">
        <el-col :xs="24" :lg="16">
          <el-card v-if="hasPermi('lab:dashboard:list')" shadow="never" class="panel-card">
            <div slot="header" class="panel-head">
              <span>待处理事项</span>
              <el-tag size="mini" type="warning">{{ todoTotal }} 项</el-tag>
            </div>
            <div class="todo-list">
              <div
                v-for="item in todoItems"
                :key="item.key"
                class="todo-item"
                @click="go(item.path)"
              >
                <span class="todo-dot" :style="{ background: item.color }"></span>
                <span class="todo-label">{{ item.label }}</span>
                <span class="todo-count" :style="{ color: item.count > 0 ? item.color : '#c0c4cc' }">{{ item.count }}</span>
                <i class="el-icon-arrow-right todo-arrow"></i>
              </div>
            </div>
            <div class="panel-tip">点击可进入对应业务页面处理；数量按当前登录账号的数据权限统计。</div>
          </el-card>

          <el-card v-if="lowStock.length" shadow="never" class="panel-card">
            <div slot="header" class="panel-head">
              <span>低库存耗材</span>
              <el-tag size="mini" type="danger">{{ lowStock.length }} 项</el-tag>
            </div>
            <el-table :data="lowStock" size="small" max-height="220">
              <el-table-column label="编号" prop="consumableCode" width="110"></el-table-column>
              <el-table-column label="名称" prop="consumableName" show-overflow-tooltip></el-table-column>
              <el-table-column label="库存" prop="stock" width="80"></el-table-column>
              <el-table-column label="预警值" prop="minStock" width="80"></el-table-column>
              <el-table-column label="单位" prop="unit" width="70"></el-table-column>
            </el-table>
          </el-card>
        </el-col>

        <el-col :xs="24" :lg="8">
          <el-card shadow="never" class="panel-card ai-card" :body-style="{ padding: '20px' }">
            <div class="ai-head">
              <div class="ai-icon"><i class="el-icon-chat-dot-round"></i></div>
              <div>
                <div class="ai-title">AI 智能助手</div>
                <div class="ai-sub">实验室设备助手 · 多智能体协同</div>
              </div>
            </div>
            <p class="ai-desc">支持设备查询、借用审批、维修派单、耗材库存、知识库问答与化学品安全查询；涉及写操作时按当前账号权限调用业务工具。</p>
            <div class="ai-features">
              <el-tag size="mini">知识库</el-tag>
              <el-tag size="mini">业务工具</el-tag>
              <el-tag size="mini">SOP 技能</el-tag>
              <el-tag size="mini">化学品安全 MCP</el-tag>
              <el-tag size="mini">联网搜索</el-tag>
            </div>
            <div class="ai-actions">
              <el-button
                type="primary"
                size="small"
                icon="el-icon-connection"
                :disabled="!aiFlow.visitUrl"
                @click="openFlow"
              >多智能体助手</el-button>
              <el-button
                size="small"
                icon="el-icon-s-promotion"
                :disabled="!aiAgent.visitUrl"
                @click="openAgent"
              >设备助手对话</el-button>
            </div>
            <div class="ai-tip">也可以点击页面右下角“智能助手”浮动按钮直接对话，抽屉内可切换到多智能体流程。</div>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </div>
</template>

<script>
import { getLabStats } from '@/api/lab/dashboard'
import { getLabAiFlow, getLabAiAgent } from '@/api/lab/ai'

const ROLE_NAMES = {
  admin: '系统管理员',
  lab_admin: '实验室管理员',
  lab_applicant: '申请人',
  lab_repair: '维修员'
}

export default {
  name: 'Index',
  data() {
    return {
      loading: false,
      stats: {
        deviceTotal: 0,
        deviceStatus: {},
        borrowStatus: {},
        repairStatus: {},
        pendingBorrow: 0,
        pendingRepair: 0,
        waitingAccept: 0,
        overdueBorrow: 0,
        lowStockCount: 0,
        pendingInspection: 0,
        lowStock: []
      },
      aiFlow: {},
      aiAgent: {},
      modules: [
        { title: '设备台账', desc: '设备信息维护、状态查询与台账导出', icon: 'el-icon-cpu', color: '#409EFF', bg: '#ecf5ff', path: '/lab/device', perm: 'lab:device:list' },
        { title: '借用管理', desc: '借用申请、审批、借出、归还与逾期管理', icon: 'el-icon-s-order', color: '#E6A23C', bg: '#fdf6ec', path: '/lab/borrow', perm: 'lab:borrow:list' },
        { title: '维修工单', desc: '设备报修、派单、维修完成与验收', icon: 'el-icon-s-tools', color: '#F56C6C', bg: '#fef0f0', path: '/lab/repair', perm: 'lab:repair:list' },
        { title: '耗材库存', desc: '耗材台账、入库出库与低库存预警', icon: 'el-icon-shopping-cart-full', color: '#67C23A', bg: '#f0f9eb', path: '/lab/consumable', perm: 'lab:consumable:list' },
        { title: '设备巡检', desc: '设备巡检记录、异常登记与处理跟踪', icon: 'el-icon-s-check', color: '#409EFF', bg: '#ecf5ff', path: '/lab/inspection', perm: 'lab:inspection:list' }
      ]
    }
  },
  computed: {
    displayName() {
      return (this.$store && this.$store.getters && (this.$store.getters.nickName || this.$store.getters.name)) || '实验室用户'
    },
    greeting() {
      const hour = new Date().getHours()
      if (hour < 6) return '夜深了'
      if (hour < 12) return '上午好'
      if (hour < 14) return '中午好'
      if (hour < 18) return '下午好'
      return '晚上好'
    },
    todayText() {
      const now = new Date()
      const week = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][now.getDay()]
      return now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日 ' + week
    },
    roleTags() {
      const roles = (this.$store && this.$store.getters && this.$store.getters.roles) || []
      return roles.map(role => ROLE_NAMES[role] || role)
    },
    visibleModules() {
      return this.modules.filter(m => this.hasPermi(m.perm))
    },
    inStockDevices() {
      return (this.stats.deviceStatus && this.stats.deviceStatus['0']) || 0
    },
    statCards() {
      const s = this.stats
      return [
        { title: '设备总数', value: s.deviceTotal || 0, desc: '在库 ' + this.inStockDevices + ' 台', color: '#409EFF', bg: '#ecf5ff', icon: 'el-icon-cpu', path: '/lab/device' },
        { title: '待审批借用', value: s.pendingBorrow || 0, desc: '等待管理员审批', color: '#E6A23C', bg: '#fdf6ec', icon: 'el-icon-s-order', path: '/lab/borrow' },
        { title: '待派单维修', value: s.pendingRepair || 0, desc: '等待管理员派单', color: '#F56C6C', bg: '#fef0f0', icon: 'el-icon-s-tools', path: '/lab/repair' },
        { title: '待验收维修', value: s.waitingAccept || 0, desc: '维修完成待验收', color: '#9254DE', bg: '#f4f0ff', icon: 'el-icon-s-claim', path: '/lab/repair' },
        { title: '逾期借用', value: s.overdueBorrow || 0, desc: '超过预计归还时间', color: '#F56C6C', bg: '#fef0f0', icon: 'el-icon-warning-outline', path: '/lab/borrow' },
        { title: '低库存耗材', value: s.lowStockCount || 0, desc: '库存达到预警线', color: '#67C23A', bg: '#f0f9eb', icon: 'el-icon-shopping-cart-full', path: '/lab/consumable' }
      ]
    },
    lowStock() {
      return this.stats.lowStock || []
    },
    todoItems() {
      const s = this.stats
      return [
        { key: 'borrow', label: '待审批借用', count: s.pendingBorrow || 0, color: '#E6A23C', path: '/lab/borrow' },
        { key: 'repair', label: '待派单维修', count: s.pendingRepair || 0, color: '#F56C6C', path: '/lab/repair' },
        { key: 'accept', label: '待验收维修', count: s.waitingAccept || 0, color: '#9254DE', path: '/lab/repair' },
        { key: 'overdue', label: '逾期未归还借用', count: s.overdueBorrow || 0, color: '#F56C6C', path: '/lab/borrow' },
        { key: 'stock', label: '低库存耗材', count: s.lowStockCount || 0, color: '#67C23A', path: '/lab/consumable' },
        { key: 'inspection', label: '待处理巡检异常', count: s.pendingInspection || 0, color: '#E6A23C', path: '/lab/inspection' }
      ]
    },
    todoTotal() {
      return this.todoItems.reduce((sum, item) => sum + Number(item.count || 0), 0)
    }
  },
  created() {
    this.loadData()
    this.loadAiConfig()
  },
  methods: {
    hasPermi(permission) {
      const permissions = (this.$store && this.$store.getters && this.$store.getters.permissions) || []
      return permissions.includes('*:*:*') || permissions.includes(permission)
    },
    go(path) {
      if (!path) {
        return
      }
      this.$router.push(path).catch(() => {})
    },
    loadData() {
      if (!this.hasPermi('lab:dashboard:list')) {
        return
      }
      this.loading = true
      getLabStats().then(res => {
        this.stats = Object.assign({}, this.stats, (res && res.data) || {})
      }).catch(() => {
      }).finally(() => {
        this.loading = false
      })
    },
    loadAiConfig() {
      getLabAiFlow().then(res => {
        this.aiFlow = (res && res.data) || {}
      }).catch(() => {
        this.aiFlow = {}
      })
      getLabAiAgent().then(res => {
        this.aiAgent = (res && res.data) || {}
      }).catch(() => {
        this.aiAgent = {}
      })
    },
    openFlow() {
      if (this.aiFlow && this.aiFlow.visitUrl) {
        window.open(this.aiFlow.visitUrl, '_blank')
      }
    },
    openAgent() {
      if (this.aiAgent && this.aiAgent.visitUrl) {
        window.open(this.aiAgent.visitUrl, '_blank')
      }
    }
  }
}
</script>

<style scoped lang="scss">
.home {
  min-height: calc(100vh - 84px);
  background: #f5f7fa;
  padding: 20px;

  .hero {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    padding: 26px 30px;
    margin-bottom: 16px;
    border-radius: 14px;
    color: #fff;
    background: linear-gradient(120deg, #0f2f57 0%, #16558c 55%, #1f7a9c 100%);
    box-shadow: 0 10px 26px rgba(15, 47, 87, 0.22);
  }

  .hero-left {
    min-width: 0;
  }

  .hero-kicker {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    margin-bottom: 12px;
    font-size: 12px;
    letter-spacing: 1px;
    color: #b9e7ff;
    background: rgba(255, 255, 255, 0.12);
    border-radius: 12px;

    i {
      font-size: 14px;
    }
  }

  .hero-title {
    margin: 0 0 10px;
    font-size: 28px;
    font-weight: 700;
    letter-spacing: 1px;
  }

  .hero-desc {
    margin: 0 0 18px;
    max-width: 760px;
    font-size: 14px;
    line-height: 1.8;
    color: #d5e8f8;
  }

  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;

    .el-button + .el-button {
      margin-left: 0;
    }
  }

  .hero-right {
    flex-shrink: 0;
    text-align: right;
    padding-left: 24px;
    border-left: 1px solid rgba(255, 255, 255, 0.2);
  }

  .hero-user {
    font-size: 16px;
    font-weight: 600;
  }

  .hero-date {
    margin-top: 6px;
    font-size: 13px;
    color: #c7ddf2;
  }

  .hero-roles {
    margin-top: 10px;
  }

  .hero-role-tag {
    margin-left: 6px;
    border-color: rgba(255, 255, 255, 0.35) !important;
    background: rgba(255, 255, 255, 0.14) !important;
  }

  .home-alert {
    margin-bottom: 16px;
  }

  .section {
    margin-bottom: 16px;
  }

  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }

  .section-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
  }

  .section-sub {
    margin-left: 10px;
    font-size: 12px;
    color: #909399;
  }

  .stat-card {
    cursor: pointer;
    margin-bottom: 16px;
    border-radius: 10px;
    border: 1px solid #ebeef5;
    transition: transform 0.2s ease, box-shadow 0.2s ease;

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(31, 45, 61, 0.12);
    }
  }

  .stat-inner {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .stat-icon {
    flex-shrink: 0;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
  }

  .stat-info {
    min-width: 0;
    flex: 1;
  }

  .stat-title {
    font-size: 13px;
    color: #606266;
    white-space: nowrap;
  }

  .stat-value {
    margin: 2px 0;
    font-size: 24px;
    font-weight: 700;
    line-height: 1.2;
  }

  .stat-desc {
    font-size: 12px;
    color: #909399;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .module-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 16px;
  }

  .module-card {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 18px 20px;
    background: #fff;
    border: 1px solid #ebeef5;
    border-radius: 10px;
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease;

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(31, 45, 61, 0.08);
    }
  }

  .module-icon {
    flex-shrink: 0;
    width: 48px;
    height: 48px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
  }

  .module-body {
    flex: 1;
    min-width: 0;
  }

  .module-title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 4px;
  }

  .module-desc {
    font-size: 12px;
    line-height: 1.5;
    color: #909399;
  }

  .module-arrow {
    flex-shrink: 0;
    color: #c0c4cc;
    font-size: 16px;
  }

  .panel-card {
    margin-bottom: 16px;
    border-radius: 10px;
    border: 1px solid #ebeef5;
  }

  .panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 15px;
    font-weight: 600;
    color: #303133;
  }

  .todo-list {
    display: flex;
    flex-wrap: wrap;
  }

  .todo-item {
    width: 50%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 14px;
    box-sizing: border-box;
    border-bottom: 1px solid #f2f4f7;
    cursor: pointer;

    &:nth-child(odd) {
      border-right: 1px solid #f2f4f7;
    }

    &:hover {
      background: #f8fafc;
    }
  }

  .todo-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .todo-label {
    flex: 1;
    font-size: 14px;
    color: #606266;
  }

  .todo-count {
    font-size: 18px;
    font-weight: 700;
  }

  .todo-arrow {
    color: #c0c4cc;
    font-size: 13px;
  }

  .panel-tip {
    margin-top: 12px;
    font-size: 12px;
    color: #909399;
  }

  .ai-card {
    .ai-head {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
    }

    .ai-icon {
      width: 46px;
      height: 46px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      color: #fff;
      background: linear-gradient(135deg, #409eff, #36a3f7);
      box-shadow: 0 6px 14px rgba(64, 158, 255, 0.3);
    }

    .ai-title {
      font-size: 16px;
      font-weight: 600;
      color: #303133;
    }

    .ai-sub {
      margin-top: 3px;
      font-size: 12px;
      color: #909399;
    }

    .ai-desc {
      margin: 0 0 12px;
      font-size: 13px;
      line-height: 1.7;
      color: #606266;
    }

    .ai-features {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 16px;
    }

    .ai-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;

      .el-button + .el-button {
        margin-left: 0;
      }
    }

    .ai-tip {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px dashed #ebeef5;
      font-size: 12px;
      line-height: 1.7;
      color: #909399;
    }
  }

  @media (max-width: 992px) {
    .hero {
      flex-direction: column;
      align-items: flex-start;
    }

    .hero-right {
      padding-left: 0;
      border-left: none;
      text-align: left;
    }
  }

  @media (max-width: 768px) {
    padding: 12px;

    .hero {
      padding: 20px;
      gap: 16px;
    }

    .hero-title {
      font-size: 22px;
    }

    .hero-actions {
      width: 100%;

      .el-button {
        flex: 1 1 120px;
        margin-left: 0 !important;
      }
    }

    .hero-right {
      width: 100%;
      padding-top: 12px;
      border-top: 1px solid rgba(255, 255, 255, 0.16);
    }

    .todo-item {
      width: 100%;
      border-right: none;
    }
  }
}
</style>
