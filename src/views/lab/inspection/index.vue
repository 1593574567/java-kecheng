<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" label-width="68px">
      <el-form-item label="巡检单号" prop="inspectionNo">
        <el-input v-model="queryParams.inspectionNo" placeholder="请输入巡检单号" clearable style="width: 200px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item label="设备名称" prop="deviceName">
        <el-input v-model="queryParams.deviceName" placeholder="请输入设备名称" clearable style="width: 200px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item label="巡检结果" prop="result">
        <el-select v-model="queryParams.result" placeholder="请选择巡检结果" clearable style="width: 140px">
          <el-option label="正常" value="0" />
          <el-option label="异常" value="1" />
        </el-select>
      </el-form-item>
      <el-form-item label="处理状态" prop="handleStatus">
        <el-select v-model="queryParams.handleStatus" placeholder="请选择处理状态" clearable style="width: 140px">
          <el-option label="待处理" value="0" />
          <el-option label="已处理" value="1" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="el-icon-plus" size="mini" @click="handleAdd" v-hasPermi="['lab:inspection:add']">新增巡检</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="danger" plain icon="el-icon-delete" size="mini" :disabled="multiple" @click="handleDelete" v-hasPermi="['lab:inspection:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="el-icon-download" size="mini" @click="handleExport" v-hasPermi="['lab:inspection:export']">导出</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="inspectionList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="巡检单号" align="center" prop="inspectionNo" width="170" :show-overflow-tooltip="true" />
      <el-table-column label="设备编号" align="center" prop="deviceCode" width="110" />
      <el-table-column label="设备名称" align="center" prop="deviceName" :show-overflow-tooltip="true" />
      <el-table-column label="巡检人" align="center" prop="inspector" width="110" />
      <el-table-column label="巡检时间" align="center" prop="inspectTime" width="165" />
      <el-table-column label="巡检结果" align="center" prop="result" width="90">
        <template slot-scope="scope">
          <el-tag v-if="scope.row.result === '0'" size="mini" type="success">正常</el-tag>
          <el-tag v-else-if="scope.row.result === '1'" size="mini" type="danger">异常</el-tag>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="异常描述" align="center" prop="issueDesc" :show-overflow-tooltip="true" />
      <el-table-column label="处理状态" align="center" prop="handleStatus" width="95">
        <template slot-scope="scope">
          <el-tag v-if="scope.row.result === '0'" size="mini" type="info">无需处理</el-tag>
          <el-tag v-else-if="scope.row.handleStatus === '1'" size="mini" type="success">已处理</el-tag>
          <el-tag v-else size="mini" type="warning">待处理</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="处理说明" align="center" prop="handleRemark" :show-overflow-tooltip="true" />
      <el-table-column label="操作" align="center" width="220" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button
            v-if="scope.row.result === '1' && scope.row.handleStatus === '0'"
            size="mini"
            type="text"
            icon="el-icon-s-check"
            @click="handleHandle(scope.row)"
            v-hasPermi="['lab:inspection:handle']"
          >处理</el-button>
          <el-button size="mini" type="text" icon="el-icon-edit" @click="handleUpdate(scope.row)" v-hasPermi="['lab:inspection:edit']">修改</el-button>
          <el-button size="mini" type="text" icon="el-icon-delete" @click="handleDelete(scope.row)" v-hasPermi="['lab:inspection:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />

    <!-- 新增/修改巡检记录 -->
    <el-dialog :title="title" :visible.sync="open" width="560px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="巡检设备" prop="deviceId">
          <el-select v-model="form.deviceId" placeholder="请选择巡检设备" filterable style="width: 100%">
            <el-option
              v-for="item in deviceOptions"
              :key="item.deviceId"
              :label="item.deviceCode + ' - ' + item.deviceName + '（' + (item.location || '未登记') + '）'"
              :value="item.deviceId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="巡检时间" prop="inspectTime">
          <el-date-picker
            v-model="form.inspectTime"
            type="datetime"
            value-format="yyyy-MM-dd HH:mm:ss"
            placeholder="请选择巡检时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="巡检结果" prop="result">
          <el-radio-group v-model="form.result" @change="handleResultChange">
            <el-radio label="0">正常</el-radio>
            <el-radio label="1">异常</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="form.result === '1'" label="异常描述" prop="issueDesc">
          <el-input v-model="form.issueDesc" type="textarea" :rows="4" placeholder="请描述异常现象和初步判断" />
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

    <!-- 异常处理对话框 -->
    <el-dialog :title="'处理异常 - ' + handleNo" :visible.sync="handleOpen" width="520px" append-to-body>
      <el-form :model="handleForm" label-width="90px">
        <el-form-item label="异常描述">
          <el-input :value="handleForm.issueDesc" type="textarea" :rows="3" disabled />
        </el-form-item>
        <el-form-item label="处理说明">
          <el-input v-model="handleForm.handleRemark" type="textarea" :rows="4" placeholder="请填写处理措施和处理结果" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitHandle">提交处理</el-button>
        <el-button @click="handleOpen = false">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { listInspection, getInspection, addInspection, updateInspection, delInspection, handleInspection } from '@/api/lab/inspection'
import { listDevice } from '@/api/lab/device'

export default {
  name: 'LabInspection',
  data() {
    return {
      loading: true,
      ids: [],
      single: true,
      multiple: true,
      showSearch: true,
      total: 0,
      inspectionList: [],
      deviceOptions: [],
      title: '',
      open: false,
      handleOpen: false,
      handleNo: '',
      handleForm: { inspectionId: undefined, issueDesc: '', handleRemark: '' },
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        inspectionNo: undefined,
        deviceName: undefined,
        result: undefined,
        handleStatus: undefined
      },
      form: {},
      rules: {
        deviceId: [{ required: true, message: '请选择巡检设备', trigger: 'change' }],
        inspectTime: [{ required: true, message: '请选择巡检时间', trigger: 'change' }]
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      listInspection(this.queryParams).then(response => {
        this.inspectionList = response.rows
        this.total = response.total
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    loadDevices() {
      listDevice({ pageNum: 1, pageSize: 200 }).then(response => {
        this.deviceOptions = response.rows || []
      })
    },
    formatNow() {
      const d = new Date()
      const p = n => String(n).padStart(2, '0')
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' +
        p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds())
    },
    cancel() {
      this.open = false
      this.reset()
    },
    reset() {
      this.form = {
        inspectionId: undefined,
        deviceId: undefined,
        inspectTime: this.formatNow(),
        result: '0',
        issueDesc: '',
        remark: undefined
      }
      this.resetForm('form')
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.handleQuery()
    },
    handleAdd() {
      this.reset()
      this.loadDevices()
      this.open = true
      this.title = '新增巡检记录'
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.inspectionId)
      this.single = selection.length !== 1
      this.multiple = !selection.length
    },
    handleUpdate(row) {
      this.reset()
      this.loadDevices()
      getInspection(row.inspectionId).then(response => {
        this.form = response.data
        if (!this.form.inspectTime) {
          this.form.inspectTime = this.formatNow()
        }
        this.open = true
        this.title = '修改巡检记录'
      })
    },
    handleResultChange(value) {
      if (value === '0') {
        this.form.issueDesc = ''
      }
    },
    submitForm() {
      this.$refs['form'].validate(valid => {
        if (!valid) {
          return
        }
        if (this.form.result === '1' && !(this.form.issueDesc || '').trim()) {
          this.$modal.msgError('异常巡检必须填写异常描述')
          return
        }
        if (this.form.inspectionId !== undefined) {
          updateInspection(this.form).then(() => {
            this.$modal.msgSuccess('修改成功')
            this.open = false
            this.getList()
          })
        } else {
          addInspection(this.form).then(() => {
            this.$modal.msgSuccess('新增巡检记录成功')
            this.open = false
            this.getList()
          })
        }
      })
    },
    handleHandle(row) {
      this.handleForm = {
        inspectionId: row.inspectionId,
        issueDesc: row.issueDesc,
        handleRemark: ''
      }
      this.handleNo = row.inspectionNo
      this.handleOpen = true
    },
    submitHandle() {
      if (!(this.handleForm.handleRemark || '').trim()) {
        this.$modal.msgError('请填写处理说明')
        return
      }
      handleInspection(this.handleForm.inspectionId, this.handleForm.handleRemark.trim()).then(() => {
        this.$modal.msgSuccess('已处理该异常巡检')
        this.handleOpen = false
        this.getList()
      })
    },
    handleDelete(row) {
      const inspectionIds = row.inspectionId || this.ids
      this.$modal.confirm('是否确认删除巡检记录编号为"' + inspectionIds + '"的数据项？').then(() => {
        return delInspection(inspectionIds)
      }).then(() => {
        this.getList()
        this.$modal.msgSuccess('删除成功')
      }).catch(() => {})
    },
    handleExport() {
      this.download('lab/inspection/export', {
        ...this.queryParams
      }, `lab_inspection_${new Date().getTime()}.xlsx`)
    }
  }
}
</script>
