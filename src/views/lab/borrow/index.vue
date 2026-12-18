<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" label-width="68px">
      <el-form-item label="申请单号" prop="applyNo">
        <el-input v-model="queryParams.applyNo" placeholder="请输入申请单号" clearable style="width: 200px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item label="设备名称" prop="deviceName">
        <el-input v-model="queryParams.deviceName" placeholder="请输入设备名称" clearable style="width: 200px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item label="申请人" prop="applicantName">
        <el-input v-model="queryParams.applicantName" placeholder="请输入申请人" clearable style="width: 160px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 140px">
          <el-option v-for="dict in dict.type.lab_borrow_status" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="el-icon-plus" size="mini" @click="handleAdd" v-hasPermi="['lab:borrow:add']">申请借用</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="danger" plain icon="el-icon-delete" size="mini" :disabled="multiple" @click="handleDelete" v-hasPermi="['lab:borrow:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="el-icon-download" size="mini" @click="handleExport" v-hasPermi="['lab:borrow:export']">导出</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="borrowList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="申请单号" align="center" prop="applyNo" width="160" :show-overflow-tooltip="true" />
      <el-table-column label="设备编号" align="center" prop="deviceCode" width="110" />
      <el-table-column label="设备名称" align="center" prop="deviceName" :show-overflow-tooltip="true" />
      <el-table-column label="申请人" align="center" prop="applicantName" width="100" />
      <el-table-column label="借用事由" align="center" prop="borrowReason" :show-overflow-tooltip="true" />
      <el-table-column label="预计借出" align="center" prop="startTime" width="150">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.startTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="预计归还" align="center" prop="endTime" width="150">
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.endTime) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.lab_borrow_status" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="AI 助手" align="center" width="90">
        <template slot-scope="scope">
          <el-button size="mini" type="text" icon="el-icon-chat-dot-round" @click="handleAskAi(scope.row)">问AI</el-button>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="300" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button v-if="scope.row.status === '0'" size="mini" type="text" icon="el-icon-s-check" @click="handleApprove(scope.row)" v-hasPermi="['lab:borrow:approve']">审批</el-button>
          <el-button v-if="scope.row.status === '1'" size="mini" type="text" icon="el-icon-sell" @click="handleIssue(scope.row)" v-hasPermi="['lab:borrow:issue']">办理借出</el-button>
          <el-button v-if="scope.row.status === '2'" size="mini" type="text" icon="el-icon-refresh-left" @click="handleReturn(scope.row)" v-hasPermi="['lab:borrow:return']">归还</el-button>
          <el-button v-if="scope.row.status === '0'" size="mini" type="text" icon="el-icon-edit" @click="handleUpdate(scope.row)" v-hasPermi="['lab:borrow:edit']">修改</el-button>
          <el-button v-if="scope.row.status === '0'" size="mini" type="text" icon="el-icon-close" @click="handleCancel(scope.row)" v-hasPermi="['lab:borrow:cancel']">取消</el-button>
          <el-button size="mini" type="text" icon="el-icon-delete" @click="handleDelete(scope.row)" v-hasPermi="['lab:borrow:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />

    <!-- 申请借用/修改对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="560px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="借用设备" prop="deviceId">
          <el-select v-model="form.deviceId" placeholder="请选择在库设备" filterable style="width: 100%">
            <el-option v-for="item in deviceOptions" :key="item.deviceId" :label="item.deviceCode + ' - ' + item.deviceName + '（' + (item.location || '未登记') + '）'" :value="item.deviceId" />
          </el-select>
        </el-form-item>
        <el-form-item label="借用事由" prop="borrowReason">
          <el-input v-model="form.borrowReason" type="textarea" placeholder="请写明课程、实验或项目用途" />
        </el-form-item>
        <el-form-item label="预计借出" prop="startTime">
          <el-date-picker v-model="form.startTime" type="datetime" value-format="yyyy-MM-dd HH:mm:ss" placeholder="请选择预计借出时间" style="width: 100%" @change="handleBorrowDateChange" />
        </el-form-item>
        <el-form-item label="预计归还" prop="endTime">
          <el-date-picker v-model="form.endTime" type="datetime" value-format="yyyy-MM-dd HH:mm:ss" placeholder="请选择预计归还时间" style="width: 100%" @change="handleBorrowDateChange" />
        </el-form-item>
        <el-alert
          v-if="isLongBorrow"
          type="warning"
          show-icon
          :closable="false"
          :title="'借用期限约 ' + borrowDays.toFixed(1) + ' 天，超过 7 天，请在备注中说明原因（由实验室管理员人工确认）'"
          style="margin-bottom: 12px"
        />
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :placeholder="isLongBorrow ? '借用超过 7 天，请填写原因（必填）' : '请输入备注'" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 审批对话框 -->
    <el-dialog :title="approveTitle" :visible.sync="approveOpen" width="480px" append-to-body>
      <el-form :model="approveForm" label-width="90px">
        <el-form-item label="审批结果">
          <el-radio-group v-model="approveForm.approved">
            <el-radio :label="true">通过</el-radio>
            <el-radio :label="false">驳回</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="审批意见">
          <el-input v-model="approveForm.approveRemark" type="textarea" placeholder="通过或驳回的原因" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitApprove">提 交</el-button>
        <el-button @click="approveOpen = false">取 消</el-button>
      </div>
    </el-dialog>
    <lab-ai-assistant ref="aiAssistant" />
  </div>
</template>

<script>
import { listBorrow, getBorrow, addBorrow, updateBorrow, delBorrow, approveBorrow, issueBorrow, returnBorrow, cancelBorrow } from "@/api/lab/borrow"
import { listDevice } from "@/api/lab/device"
import LabAiAssistant from '@/components/LabAiAssistant/index.vue'

export default {
  name: "LabBorrow",
  components: { LabAiAssistant },
  dicts: ['lab_borrow_status'],
  data() {
    return {
      loading: true,
      ids: [],
      single: true,
      multiple: true,
      showSearch: true,
      total: 0,
      borrowList: [],
      deviceOptions: [],
      title: "",
      open: false,
      approveOpen: false,
      approveTitle: "",
      approveForm: {
        borrowId: undefined,
        approved: true,
        approveRemark: ""
      },
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        applyNo: undefined,
        deviceName: undefined,
        applicantName: undefined,
        status: undefined
      },
      form: {},
      rules: {
        deviceId: [{ required: true, message: "请选择借用设备", trigger: "change" }],
        borrowReason: [{ required: true, message: "借用事由不能为空", trigger: "blur" }],
        remark: [{ validator: this.validateBorrowRemark, trigger: "blur" }]
      }
    }
  },
  computed: {
    borrowDays() {
      const start = this.parseBorrowDate(this.form.startTime)
      const end = this.parseBorrowDate(this.form.endTime)
      if (start == null || end == null) {
        return null
      }
      return (end - start) / (24 * 60 * 60 * 1000)
    },
    isLongBorrow() {
      return this.borrowDays != null && this.borrowDays > 7
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      listBorrow(this.queryParams).then(response => {
        this.borrowList = response.rows
        this.total = response.total
        this.loading = false
      })
    },
    loadAvailableDevices() {
      listDevice({ pageNum: 1, pageSize: 200, status: "0" }).then(response => {
        this.deviceOptions = response.rows || []
      })
    },
    cancel() {
      this.open = false
      this.reset()
    },
    reset() {
      this.form = {
        borrowId: undefined,
        deviceId: undefined,
        borrowReason: undefined,
        startTime: undefined,
        endTime: undefined,
        remark: undefined
      }
      this.resetForm("form")
    },
    parseBorrowDate(value) {
      if (!value) {
        return null
      }
      const time = value instanceof Date
        ? value.getTime()
        : new Date(String(value).replace(/-/g, "/")).getTime()
      return Number.isNaN(time) ? null : time
    },
    validateBorrowRemark(rule, value, callback) {
      if (this.isLongBorrow && !String(value || "").trim()) {
        callback(new Error("借用超过 7 天，请在备注中填写原因"))
      } else {
        callback()
      }
    },
    handleBorrowDateChange() {
      this.$nextTick(() => {
        if (this.$refs.form) {
          this.$refs.form.validateField("remark")
        }
      })
      if (this.isLongBorrow) {
        this.$modal.msgWarning("借用期限超过 7 天，请在备注中说明原因")
      }
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm("queryForm")
      this.handleQuery()
    },
    handleAdd() {
      this.reset()
      this.loadAvailableDevices()
      this.open = true
      this.title = "申请借用设备"
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.borrowId)
      this.single = selection.length !== 1
      this.multiple = !selection.length
    },
    handleUpdate(row) {
      this.reset()
      this.loadAvailableDevices()
      getBorrow(row.borrowId).then(response => {
        this.form = response.data
        this.open = true
        this.title = "修改借用申请"
      })
    },
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.isLongBorrow && !String(this.form.remark || "").trim()) {
            this.$modal.msgWarning("借用超过 7 天，请在备注中填写原因")
            return
          }
          if (this.form.borrowId != undefined) {
            updateBorrow(this.form).then(() => {
              this.$modal.msgSuccess("修改成功")
              this.open = false
              this.getList()
            })
          } else {
            addBorrow(this.form).then(() => {
              this.$modal.msgSuccess("申请已提交，请等待审批")
              this.open = false
              this.getList()
            })
          }
        }
      })
    },
    handleApprove(row) {
      this.approveForm = {
        borrowId: row.borrowId,
        approved: true,
        approveRemark: ""
      }
      this.approveTitle = "审批借用申请 " + row.applyNo
      this.approveOpen = true
    },
    submitApprove() {
      approveBorrow(this.approveForm.borrowId, this.approveForm.approved, this.approveForm.approveRemark).then(() => {
        this.$modal.msgSuccess(this.approveForm.approved ? "审批通过" : "已驳回")
        this.approveOpen = false
        this.getList()
      })
    },
    handleIssue(row) {
      this.$modal.confirm('确认已向申请人发放设备 "' + row.deviceName + '"，并办理借出？').then(() => {
        return issueBorrow(row.borrowId)
      }).then(() => {
        this.$modal.msgSuccess("已办理借出")
        this.getList()
      }).catch(() => {})
    },
    handleReturn(row) {
      this.$modal.confirm('确认设备 "' + row.deviceName + '" 已归还？').then(() => {
        return returnBorrow(row.borrowId)
      }).then(() => {
        this.$modal.msgSuccess("已登记归还")
        this.getList()
      }).catch(() => {})
    },
    handleCancel(row) {
      this.$modal.confirm('确认取消借用申请 "' + row.applyNo + '"？').then(() => {
        return cancelBorrow(row.borrowId)
      }).then(() => {
        this.$modal.msgSuccess("已取消")
        this.getList()
      }).catch(() => {})
    },
    handleDelete(row) {
      const borrowIds = row.borrowId || this.ids
      this.$modal.confirm('是否确认删除借用申请编号为"' + borrowIds + '"的数据项？').then(() => {
        return delBorrow(borrowIds)
      }).then(() => {
        this.getList()
        this.$modal.msgSuccess("删除成功")
      }).catch(() => {})
    },
    handleAskAi(row) {
      this.$refs.aiAssistant.open({
        bizType: 'borrow',
        bizId: row.borrowId,
        bizLabel: row.applyNo + '，设备 ' + row.deviceCode + ' ' + row.deviceName
      })
    },
    handleExport() {
      this.download('lab/borrow/export', {
        ...this.queryParams
      }, `lab_borrow_${new Date().getTime()}.xlsx`)
    }
  }
}
</script>
