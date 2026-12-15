<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" label-width="68px">
      <el-form-item label="维修单号" prop="repairNo">
        <el-input v-model="queryParams.repairNo" placeholder="请输入维修单号" clearable style="width: 200px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item label="设备名称" prop="deviceName">
        <el-input v-model="queryParams.deviceName" placeholder="请输入设备名称" clearable style="width: 200px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 140px">
          <el-option v-for="dict in dict.type.lab_repair_status" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="故障等级" prop="faultLevel">
        <el-select v-model="queryParams.faultLevel" placeholder="请选择故障等级" clearable style="width: 140px">
          <el-option v-for="dict in dict.type.lab_fault_level" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="el-icon-plus" size="mini" @click="handleAdd" v-hasPermi="['lab:repair:add']">设备报修</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="danger" plain icon="el-icon-delete" size="mini" :disabled="multiple" @click="handleDelete" v-hasPermi="['lab:repair:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="el-icon-download" size="mini" @click="handleExport" v-hasPermi="['lab:repair:export']">导出</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="repairList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="维修单号" align="center" prop="repairNo" width="160" :show-overflow-tooltip="true" />
      <el-table-column label="设备编号" align="center" prop="deviceCode" width="110" />
      <el-table-column label="设备名称" align="center" prop="deviceName" :show-overflow-tooltip="true" />
      <el-table-column label="报修人" align="center" prop="reporterName" width="100" />
      <el-table-column label="故障描述" align="center" prop="faultDesc" :show-overflow-tooltip="true" />
      <el-table-column label="故障等级" align="center" prop="faultLevel" width="90">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.lab_fault_level" :value="scope.row.faultLevel" />
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template slot-scope="scope">
          <dict-tag :options="dict.type.lab_repair_status" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="维修人" align="center" prop="assignee" width="100" />
      <el-table-column label="维修结果" align="center" prop="repairResult" :show-overflow-tooltip="true" />
      <el-table-column label="AI 助手" align="center" width="90">
        <template slot-scope="scope">
          <el-button size="mini" type="text" icon="el-icon-chat-dot-round" @click="handleAskAi(scope.row)">问AI</el-button>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="300" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button v-if="scope.row.status === '0'" size="mini" type="text" icon="el-icon-s-promotion" @click="handleAssign(scope.row)" v-hasPermi="['lab:repair:assign']">派单</el-button>
          <el-button v-if="scope.row.status === '1'" size="mini" type="text" icon="el-icon-s-tools" @click="handleFinish(scope.row)" v-hasPermi="['lab:repair:finish']">完成维修</el-button>
          <el-button v-if="scope.row.status === '2'" size="mini" type="text" icon="el-icon-s-check" @click="handleAccept(scope.row)" v-hasPermi="['lab:repair:accept']">验收</el-button>
          <el-button v-if="scope.row.status === '0'" size="mini" type="text" icon="el-icon-edit" @click="handleUpdate(scope.row)" v-hasPermi="['lab:repair:edit']">修改</el-button>
          <el-button v-if="scope.row.status === '0'" size="mini" type="text" icon="el-icon-close" @click="handleCancel(scope.row)" v-hasPermi="['lab:repair:cancel']">取消</el-button>
          <el-button size="mini" type="text" icon="el-icon-delete" @click="handleDelete(scope.row)" v-hasPermi="['lab:repair:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />

    <!-- 报修/修改对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="560px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="报修设备" prop="deviceId">
          <el-select v-model="form.deviceId" placeholder="请选择在库设备" filterable style="width: 100%">
            <el-option v-for="item in deviceOptions" :key="item.deviceId" :label="item.deviceCode + ' - ' + item.deviceName + '（' + (item.location || '未登记') + '）'" :value="item.deviceId" />
          </el-select>
        </el-form-item>
        <el-form-item label="故障等级" prop="faultLevel">
          <el-select v-model="form.faultLevel" placeholder="请选择故障等级" style="width: 100%">
            <el-option v-for="dict in dict.type.lab_fault_level" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="故障描述" prop="faultDesc">
          <el-input v-model="form.faultDesc" type="textarea" :rows="4" placeholder="请描述故障现象、出现时间和已尝试的处理" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 派单对话框 -->
    <el-dialog :title="'派单 - ' + assignNo" :visible.sync="assignOpen" width="460px" append-to-body>
      <el-form :model="assignForm" label-width="100px">
        <el-form-item label="维修人账号">
          <el-input v-model="assignForm.assignee" placeholder="请输入维修人账号，例如 lab_repair" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitAssign">确认派单</el-button>
        <el-button @click="assignOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 完成维修对话框 -->
    <el-dialog :title="'完成维修 - ' + finishNo" :visible.sync="finishOpen" width="500px" append-to-body>
      <el-form :model="finishForm" label-width="90px">
        <el-form-item label="维修结果">
          <el-input v-model="finishForm.repairResult" type="textarea" :rows="4" placeholder="请填写处理过程和维修结果" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitFinish">提交维修结果</el-button>
        <el-button @click="finishOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 验收对话框 -->
    <el-dialog :title="'验收 - ' + acceptNo" :visible.sync="acceptOpen" width="500px" append-to-body>
      <el-form :model="acceptForm" label-width="90px">
        <el-form-item label="验收结果">
          <el-radio-group v-model="acceptForm.accepted">
            <el-radio :label="true">通过</el-radio>
            <el-radio :label="false">不通过</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="验收意见">
          <el-input v-model="acceptForm.acceptRemark" type="textarea" :rows="3" placeholder="请输入验收意见" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitAccept">提交验收</el-button>
        <el-button @click="acceptOpen = false">取 消</el-button>
      </div>
    </el-dialog>
    <lab-ai-assistant ref="aiAssistant" />
  </div>
</template>

<script>
import { listRepair, getRepair, addRepair, updateRepair, delRepair, assignRepair, finishRepair, acceptRepair, cancelRepair } from "@/api/lab/repair"
import { listDevice } from "@/api/lab/device"
import LabAiAssistant from '@/components/LabAiAssistant/index.vue'

export default {
  name: "LabRepair",
  components: { LabAiAssistant },
  dicts: ['lab_repair_status', 'lab_fault_level'],
  data() {
    return {
      loading: true,
      ids: [],
      single: true,
      multiple: true,
      showSearch: true,
      total: 0,
      repairList: [],
      deviceOptions: [],
      title: "",
      open: false,
      assignOpen: false,
      assignNo: "",
      assignForm: { repairId: undefined, assignee: "lab_repair" },
      finishOpen: false,
      finishNo: "",
      finishForm: { repairId: undefined, repairResult: "" },
      acceptOpen: false,
      acceptNo: "",
      acceptForm: { repairId: undefined, accepted: true, acceptRemark: "" },
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        repairNo: undefined,
        deviceName: undefined,
        status: undefined,
        faultLevel: undefined
      },
      form: {},
      rules: {
        deviceId: [{ required: true, message: "请选择报修设备", trigger: "change" }],
        faultDesc: [{ required: true, message: "故障描述不能为空", trigger: "blur" }]
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      listRepair(this.queryParams).then(response => {
        this.repairList = response.rows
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
        repairId: undefined,
        deviceId: undefined,
        faultLevel: "1",
        faultDesc: undefined,
        remark: undefined
      }
      this.resetForm("form")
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
      this.title = "设备报修"
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.repairId)
      this.single = selection.length !== 1
      this.multiple = !selection.length
    },
    handleUpdate(row) {
      this.reset()
      this.loadAvailableDevices()
      getRepair(row.repairId).then(response => {
        this.form = response.data
        this.open = true
        this.title = "修改维修工单"
      })
    },
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.repairId != undefined) {
            updateRepair(this.form).then(() => {
              this.$modal.msgSuccess("修改成功")
              this.open = false
              this.getList()
            })
          } else {
            addRepair(this.form).then(() => {
              this.$modal.msgSuccess("报修成功，等待管理员派单")
              this.open = false
              this.getList()
            })
          }
        }
      })
    },
    handleAssign(row) {
      this.assignForm = { repairId: row.repairId, assignee: "lab_repair" }
      this.assignNo = row.repairNo
      this.assignOpen = true
    },
    submitAssign() {
      if (!this.assignForm.assignee) {
        this.$modal.msgError("请填写维修人账号")
        return
      }
      assignRepair(this.assignForm.repairId, this.assignForm.assignee).then(() => {
        this.$modal.msgSuccess("派单成功")
        this.assignOpen = false
        this.getList()
      })
    },
    handleFinish(row) {
      this.finishForm = { repairId: row.repairId, repairResult: "" }
      this.finishNo = row.repairNo
      this.finishOpen = true
    },
    submitFinish() {
      if (!this.finishForm.repairResult) {
        this.$modal.msgError("请填写维修结果")
        return
      }
      finishRepair(this.finishForm.repairId, this.finishForm.repairResult).then(() => {
        this.$modal.msgSuccess("已提交维修结果，等待验收")
        this.finishOpen = false
        this.getList()
      })
    },
    handleAccept(row) {
      this.acceptForm = { repairId: row.repairId, accepted: true, acceptRemark: "" }
      this.acceptNo = row.repairNo
      this.acceptOpen = true
    },
    submitAccept() {
      acceptRepair(this.acceptForm.repairId, this.acceptForm.accepted, this.acceptForm.acceptRemark).then(() => {
        this.$modal.msgSuccess(this.acceptForm.accepted ? "验收通过" : "验收不通过，已退回维修")
        this.acceptOpen = false
        this.getList()
      })
    },
    handleCancel(row) {
      this.$modal.confirm('确认取消维修工单 "' + row.repairNo + '"？').then(() => {
        return cancelRepair(row.repairId)
      }).then(() => {
        this.$modal.msgSuccess("已取消")
        this.getList()
      }).catch(() => {})
    },
    handleDelete(row) {
      const repairIds = row.repairId || this.ids
      this.$modal.confirm('是否确认删除维修工单编号为"' + repairIds + '"的数据项？').then(() => {
        return delRepair(repairIds)
      }).then(() => {
        this.getList()
        this.$modal.msgSuccess("删除成功")
      }).catch(() => {})
    },
    handleAskAi(row) {
      this.$refs.aiAssistant.open({
        bizType: 'repair',
        bizId: row.repairId,
        bizLabel: row.repairNo + '，设备 ' + row.deviceCode + ' ' + row.deviceName
      })
    },
    handleExport() {
      this.download('lab/repair/export', {
        ...this.queryParams
      }, `lab_repair_${new Date().getTime()}.xlsx`)
    }
  }
}
</script>
