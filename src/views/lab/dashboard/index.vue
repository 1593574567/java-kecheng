<template>
  <div class="app-container lab-dashboard">
    <div v-loading="loading">
      <el-alert
        v-if="stats.overdueBorrow > 0"
        type="warning"
        show-icon
        :closable="false"
        :title="'当前有 ' + stats.overdueBorrow + ' 条借用已逾期未归还，请及时催还'"
        style="margin-bottom: 16px"
      />
      <el-row :gutter="16">
        <el-col :span="4" :xs="12" :sm="8" :md="4" v-for="card in cards" :key="card.title">
          <el-card shadow="hover" class="stat-card">
            <div class="stat-title">{{ card.title }}</div>
            <div class="stat-value" :style="{ color: card.color }">{{ card.value }}</div>
            <div class="stat-desc">{{ card.desc }}</div>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="16" style="margin-top: 16px">
        <el-col :span="8" :xs="24" :sm="24" :md="8" class="dashboard-col">
          <el-card shadow="never">
            <div slot="header">设备状态分布</div>
            <div ref="deviceChart" style="height: 300px"></div>
          </el-card>
        </el-col>
        <el-col :span="8" :xs="24" :sm="24" :md="8" class="dashboard-col">
          <el-card shadow="never">
            <div slot="header">借用申请状态分布</div>
            <div ref="borrowChart" style="height: 300px"></div>
          </el-card>
        </el-col>
        <el-col :span="8" :xs="24" :sm="24" :md="8" class="dashboard-col">
          <el-card shadow="never">
            <div slot="header">维修工单状态分布</div>
            <div ref="repairChart" style="height: 300px"></div>
          </el-card>
        </el-col>
      </el-row>

      <el-row :gutter="16" style="margin-top: 16px">
        <el-col :span="12" :xs="24" :sm="24" :md="12" class="dashboard-col">
          <el-card shadow="never">
            <div slot="header">借用/维修工单月度趋势</div>
            <div ref="trendChart" style="height: 320px"></div>
          </el-card>
        </el-col>
        <el-col :span="12" :xs="24" :sm="24" :md="12" class="dashboard-col">
          <el-card shadow="never">
            <div slot="header">
              <span>低库存耗材预警</span>
              <el-tag type="danger" size="mini" style="float: right">{{ lowStock.length }} 项</el-tag>
            </div>
            <el-table :data="lowStock" size="small" max-height="320">
              <el-table-column label="编号" prop="consumableCode" width="100"></el-table-column>
              <el-table-column label="名称" prop="consumableName" show-overflow-tooltip></el-table-column>
              <el-table-column label="库存" prop="stock" width="70"></el-table-column>
              <el-table-column label="预警值" prop="minStock" width="75"></el-table-column>
              <el-table-column label="单位" prop="unit" width="60"></el-table-column>
            </el-table>
          </el-card>
        </el-col>
      </el-row>
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import { getLabStats } from '@/api/lab/dashboard'

const STATUS_LABELS = {
  lab_device_status: { '0': '在库', '1': '借出', '2': '维修中', '3': '报废' },
  lab_borrow_status: { '0': '待审批', '1': '已批准', '2': '已借出', '3': '已归还', '4': '已驳回', '5': '已取消' },
  lab_repair_status: { '0': '待派单', '1': '维修中', '2': '待验收', '3': '已完成', '4': '已取消' }
}

export default {
  name: 'LabDashboard',
  data() {
    return {
      loading: true,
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
        lowStock: [],
        borrowMonth: [],
        repairMonth: []
      },
      charts: {}
    }
  },
  computed: {
    cards() {
      const s = this.stats
      return [
        { title: '设备总数', value: s.deviceTotal || 0, desc: '实验室在册设备台账', color: '#409EFF' },
        { title: '待审批借用', value: s.pendingBorrow || 0, desc: '等待实验室管理员审批', color: '#E6A23C' },
        { title: '待派单维修', value: s.pendingRepair || 0, desc: '等待管理员派单的报修', color: '#F56C6C' },
        { title: '待验收维修', value: s.waitingAccept || 0, desc: '维修完成等待验收', color: '#9254DE' },
        { title: '逾期借用', value: s.overdueBorrow || 0, desc: '超过预计归还时间未归还', color: '#F56C6C' },
        { title: '低库存耗材', value: s.lowStockCount || 0, desc: '库存低于预警值的耗材', color: '#67C23A' }
      ]
    },
    lowStock() {
      return this.stats.lowStock || []
    }
  },
  created() {
    this.getStats()
  },
  mounted() {
    window.addEventListener('resize', this.resizeCharts)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.resizeCharts)
    this.disposeCharts()
  },
  methods: {
    getStats() {
      this.loading = true
      getLabStats().then(response => {
        this.stats = Object.assign({}, this.stats, response.data || {})
        this.loading = false
        this.$nextTick(() => {
          this.initCharts()
        })
      }).catch(() => {
        this.loading = false
      })
    },
    labelOf(dictType, value) {
      const map = STATUS_LABELS[dictType] || {}
      return map[String(value)] || String(value)
    },
    toPieData(statusMap, dictType) {
      const map = statusMap || {}
      return Object.keys(map).map(key => ({
        name: this.labelOf(dictType, key),
        value: Number(map[key]) || 0
      }))
    },
    normalizeMonth(list) {
      return (list || []).map(item => {
        const month = item.month || item.MONTH || ''
        const total = item.total !== undefined ? item.total : (item.TOTAL !== undefined ? item.TOTAL : 0)
        return { month, total: Number(total) || 0 }
      })
    },
    initCharts() {
      this.disposeCharts()
      const pieOption = (data) => ({
        tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
        legend: { bottom: 0, type: 'scroll' },
        series: [{
          type: 'pie',
          radius: ['40%', '65%'],
          center: ['50%', '45%'],
          avoidLabelOverlap: true,
          data: data,
          label: { formatter: '{b}\n{c}' }
        }]
      })

      this.charts.device = echarts.init(this.$refs.deviceChart)
      this.charts.device.setOption(pieOption(this.toPieData(this.stats.deviceStatus, 'lab_device_status')))

      this.charts.borrow = echarts.init(this.$refs.borrowChart)
      this.charts.borrow.setOption(pieOption(this.toPieData(this.stats.borrowStatus, 'lab_borrow_status')))

      this.charts.repair = echarts.init(this.$refs.repairChart)
      this.charts.repair.setOption(pieOption(this.toPieData(this.stats.repairStatus, 'lab_repair_status')))

      const borrowMonth = this.normalizeMonth(this.stats.borrowMonth)
      const repairMonth = this.normalizeMonth(this.stats.repairMonth)
      const monthSet = {}
      borrowMonth.forEach(item => { if (item.month) monthSet[item.month] = true })
      repairMonth.forEach(item => { if (item.month) monthSet[item.month] = true })
      const months = Object.keys(monthSet).sort()
      const borrowMap = {}
      const repairMap = {}
      borrowMonth.forEach(item => { borrowMap[item.month] = item.total })
      repairMonth.forEach(item => { repairMap[item.month] = item.total })

      this.charts.trend = echarts.init(this.$refs.trendChart)
      this.charts.trend.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: ['借用申请', '维修工单'], top: 0 },
        grid: { top: 40, left: '3%', right: '3%', bottom: '3%', containLabel: true },
        xAxis: { type: 'category', data: months },
        yAxis: { type: 'value', minInterval: 1 },
        series: [
          {
            name: '借用申请',
            type: 'bar',
            barMaxWidth: 30,
            data: months.map(m => borrowMap[m] || 0),
            itemStyle: { color: '#409EFF' }
          },
          {
            name: '维修工单',
            type: 'line',
            smooth: true,
            data: months.map(m => repairMap[m] || 0),
            itemStyle: { color: '#F56C6C' }
          }
        ]
      })
    },
    resizeCharts() {
      Object.keys(this.charts).forEach(key => {
        if (this.charts[key]) {
          this.charts[key].resize()
        }
      })
    },
    disposeCharts() {
      Object.keys(this.charts).forEach(key => {
        if (this.charts[key]) {
          this.charts[key].dispose()
        }
      })
      this.charts = {}
    }
  }
}
</script>

<style scoped>
.stat-card {
  text-align: center;
}
.stat-title {
  font-size: 14px;
  color: #606266;
}
.stat-value {
  font-size: 30px;
  font-weight: bold;
  margin: 12px 0 8px;
}
.stat-desc {
  font-size: 12px;
  color: #909399;
}

@media (max-width: 992px) {
  .dashboard-col {
    margin-bottom: 16px;
  }
}
</style>
