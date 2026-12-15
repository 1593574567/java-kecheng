<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch" label-width="68px">
      <el-form-item label="耗材编号" prop="consumableCode">
        <el-input v-model="queryParams.consumableCode" placeholder="请输入耗材编号" clearable style="width: 200px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item label="耗材名称" prop="consumableName">
        <el-input v-model="queryParams.consumableName" placeholder="请输入耗材名称" clearable style="width: 200px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item label="分类" prop="category">
        <el-input v-model="queryParams.category" placeholder="请输入分类" clearable style="width: 160px" @keyup.enter.native="handleQuery" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="el-icon-plus" size="mini" @click="handleAdd" v-hasPermi="['lab:consumable:add']">新增</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="danger" plain icon="el-icon-delete" size="mini" :disabled="multiple" @click="handleDelete" v-hasPermi="['lab:consumable:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="el-icon-download" size="mini" @click="handleExport" v-hasPermi="['lab:consumable:export']">导出</el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="consumableList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column label="耗材编号" align="center" prop="consumableCode" width="120" />
      <el-table-column label="耗材名称" align="center" prop="consumableName" :show-overflow-tooltip="true" />
      <el-table-column label="分类" align="center" prop="category" width="110" />
      <el-table-column label="规格" align="center" prop="spec" width="120" />
      <el-table-column label="单位" align="center" prop="unit" width="70" />
      <el-table-column label="当前库存" align="center" prop="stock" width="100">
        <template slot-scope="scope">
          <span :style="{ color: scope.row.stock <= scope.row.minStock ? '#F56C6C' : 'inherit', fontWeight: scope.row.stock <= scope.row.minStock ? 'bold' : 'normal' }">
            {{ scope.row.stock }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="预警值" align="center" prop="minStock" width="80" />
      <el-table-column label="存放位置" align="center" prop="location" width="120" />
      <el-table-column label="AI 助手" align="center" width="90">
        <template slot-scope="scope">
          <el-button size="mini" type="text" icon="el-icon-chat-dot-round" @click="handleAskAi(scope.row)">问AI</el-button>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="300" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button size="mini" type="text" icon="el-icon-download" @click="handleStock(scope.row, 'in')" v-hasPermi="['lab:consumable:in']">入库</el-button>
          <el-button size="mini" type="text" icon="el-icon-upload2" @click="handleStock(scope.row, 'out')" v-hasPermi="['lab:consumable:out']">出库</el-button>
          <el-button size="mini" type="text" icon="el-icon-document" @click="handleRecords(scope.row)" v-hasPermi="['lab:consumable:query']">记录</el-button>
          <el-button size="mini" type="text" icon="el-icon-edit" @click="handleUpdate(scope.row)" v-hasPermi="['lab:consumable:edit']">修改</el-button>
          <el-button size="mini" type="text" icon="el-icon-delete" @click="handleDelete(scope.row)" v-hasPermi="['lab:consumable:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />

    <!-- 新增/修改耗材对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="620px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="90px">
        <el-row>
          <el-col :span="12">
            <el-form-item label="耗材编号" prop="consumableCode">
              <el-input v-model="form.consumableCode" placeholder="例如 CON-006" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="耗材名称" prop="consumableName">
              <el-input v-model="form.consumableName" placeholder="请输入耗材名称" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="分类" prop="category">
              <el-input v-model="form.category" placeholder="例如 实验耗材" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="规格" prop="spec">
              <el-input v-model="form.spec" placeholder="请输入规格" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="单位" prop="unit">
              <el-input v-model="form.unit" placeholder="例如 个/盒/包" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="预警值" prop="minStock">
              <el-input-number v-model="form.minStock" :min="0" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12" v-if="form.consumableId == undefined">
            <el-form-item label="初始库存" prop="stock">
              <el-input-number v-model="form.stock" :min="0" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="存放位置" prop="location">
              <el-input v-model="form.location" placeholder="例如 实验楼B207" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 入库/出库对话框 -->
    <el-dialog :title="stockTitle" :visible.sync="stockOpen" width="460px" append-to-body>
      <el-form :model="stockForm" label-width="90px">
        <el-form-item label="耗材">
          <span>{{ stockForm.consumableName }}</span>
        </el-form-item>
        <el-form-item :label="stockForm.type === 'in' ? '入库数量' : '出库数量'">
          <el-input-number v-model="stockForm.quantity" :min="1" controls-position="right" style="width: 100%" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="stockForm.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitStock">确 定</el-button>
        <el-button @click="stockOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 出入库记录对话框 -->
    <el-dialog :title="'出入库记录 - ' + recordName" :visible.sync="recordOpen" width="760px" append-to-body>
      <el-table v-loading="recordLoading" :data="recordList" size="small">
        <el-table-column label="时间" align="center" prop="recordTime" width="160">
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.recordTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="类型" align="center" prop="recordType" width="80">
          <template slot-scope="scope">
            <dict-tag :options="dict.type.lab_consumable_record_type" :value="scope.row.recordType" />
          </template>
        </el-table-column>
        <el-table-column label="数量" align="center" prop="quantity" width="80" />
        <el-table-column label="操作人" align="center" prop="operatorName" width="100" />
        <el-table-column label="备注" align="center" prop="remark" :show-overflow-tooltip="true" />
      </el-table>
      <pagination v-show="recordTotal > 0" :total="recordTotal" :page.sync="recordQuery.pageNum" :limit.sync="recordQuery.pageSize" @pagination="getRecords" />
    </el-dialog>
    <lab-ai-assistant ref="aiAssistant" />
  </div>
</template>

<script>
import { listConsumable, getConsumable, addConsumable, updateConsumable, delConsumable, stockIn, stockOut, listConsumableRecords } from "@/api/lab/consumable"
import LabAiAssistant from '@/components/LabAiAssistant/index.vue'

export default {
  name: "LabConsumable",
  components: { LabAiAssistant },
  dicts: ['lab_consumable_record_type'],
  data() {
    return {
      loading: true,
      ids: [],
      single: true,
      multiple: true,
      showSearch: true,
      total: 0,
      consumableList: [],
      title: "",
      open: false,
      stockOpen: false,
      stockTitle: "",
      stockForm: {
        consumableId: undefined,
        consumableName: "",
        type: "in",
        quantity: 1,
        remark: ""
      },
      recordOpen: false,
      recordName: "",
      recordLoading: false,
      recordList: [],
      recordTotal: 0,
      recordQuery: {
        pageNum: 1,
        pageSize: 10,
        consumableId: undefined
      },
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        consumableCode: undefined,
        consumableName: undefined,
        category: undefined
      },
      form: {},
      rules: {
        consumableCode: [{ required: true, message: "耗材编号不能为空", trigger: "blur" }],
        consumableName: [{ required: true, message: "耗材名称不能为空", trigger: "blur" }]
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.loading = true
      listConsumable(this.queryParams).then(response => {
        this.consumableList = response.rows
        this.total = response.total
        this.loading = false
      })
    },
    cancel() {
      this.open = false
      this.reset()
    },
    reset() {
      this.form = {
        consumableId: undefined,
        consumableCode: undefined,
        consumableName: undefined,
        category: undefined,
        spec: undefined,
        unit: "个",
        stock: 0,
        minStock: 0,
        location: undefined,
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
      this.open = true
      this.title = "新增耗材"
    },
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.consumableId)
      this.single = selection.length !== 1
      this.multiple = !selection.length
    },
    handleUpdate(row) {
      this.reset()
      getConsumable(row.consumableId).then(response => {
        this.form = response.data
        this.open = true
        this.title = "修改耗材"
      })
    },
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.consumableId != undefined) {
            updateConsumable(this.form).then(() => {
              this.$modal.msgSuccess("修改成功")
              this.open = false
              this.getList()
            })
          } else {
            addConsumable(this.form).then(() => {
              this.$modal.msgSuccess("新增成功")
              this.open = false
              this.getList()
            })
          }
        }
      })
    },
    handleStock(row, type) {
      this.stockForm = {
        consumableId: row.consumableId,
        consumableName: row.consumableName,
        type: type,
        quantity: 1,
        remark: ""
      }
      this.stockTitle = (type === "in" ? "耗材入库 - " : "耗材出库 - ") + row.consumableName
      this.stockOpen = true
    },
    submitStock() {
      const f = this.stockForm
      if (!f.quantity || f.quantity <= 0) {
        this.$modal.msgError("数量必须大于0")
        return
      }
      const action = f.type === "in" ? stockIn(f.consumableId, f.quantity, f.remark) : stockOut(f.consumableId, f.quantity, f.remark)
      action.then(() => {
        this.$modal.msgSuccess(f.type === "in" ? "入库成功" : "出库成功")
        this.stockOpen = false
        this.getList()
      })
    },
    handleRecords(row) {
      this.recordName = row.consumableName
      this.recordQuery = { pageNum: 1, pageSize: 10, consumableId: row.consumableId }
      this.recordOpen = true
      this.getRecords()
    },
    getRecords() {
      this.recordLoading = true
      listConsumableRecords(this.recordQuery).then(response => {
        this.recordList = response.rows
        this.recordTotal = response.total
        this.recordLoading = false
      })
    },
    handleDelete(row) {
      const consumableIds = row.consumableId || this.ids
      this.$modal.confirm('是否确认删除耗材编号为"' + consumableIds + '"的数据项？').then(() => {
        return delConsumable(consumableIds)
      }).then(() => {
        this.getList()
        this.$modal.msgSuccess("删除成功")
      }).catch(() => {})
    },
    handleAskAi(row) {
      this.$refs.aiAssistant.open({
        bizType: 'consumable',
        bizId: row.consumableId,
        bizLabel: row.consumableCode + '（' + row.consumableName + '）'
      })
    },
    handleExport() {
      this.download('lab/consumable/export', {
        ...this.queryParams
      }, `lab_consumable_${new Date().getTime()}.xlsx`)
    }
  }
}
</script>
