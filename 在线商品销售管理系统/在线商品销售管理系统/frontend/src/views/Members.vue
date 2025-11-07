<template>
  <div class="members-container">
    <div class="page-header">
      <h2>会员管理</h2>
      <el-button type="primary" @click="handleAdd">新增会员</el-button>
    </div>

    <!-- 搜索栏 -->
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="会员ID">
          <el-input v-model="searchForm.会员ID" placeholder="请输入会员ID"></el-input>
        </el-form-item>
        <el-form-item label="会员等级">
          <el-select v-model="searchForm.会员等级" placeholder="请选择会员等级">
            <el-option label="全部" value=""></el-option>
            <el-option label="普通" value="普通"></el-option>
            <el-option label="黄金" value="黄金"></el-option>
            <el-option label="白金" value="白金"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 会员列表 -->
    <el-card class="table-card">
      <el-table :data="members" style="width: 100%" v-loading="loading">
        <el-table-column prop="会员ID" label="会员ID" width="80"></el-table-column>
        <el-table-column prop="姓名" label="姓名"></el-table-column>
        <el-table-column prop="电话" label="电话"></el-table-column>
        <el-table-column prop="会员等级" label="会员等级">
          <template #default="scope">
            <el-tag :type="getMemberLevelTag(scope.row.会员等级)">
              {{ scope.row.会员等级 }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="积分" label="积分"></el-table-column>
        <el-table-column prop="注册时间" label="注册时间"></el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="scope">
            <el-button type="primary" size="small" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button type="danger" size="small" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      :title="dialogTitle"
      v-model="dialogVisible"
      width="500px"
    >
      <el-form :model="form" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="姓名" prop="姓名">
          <el-input v-model="form.姓名"></el-input>
        </el-form-item>
        <el-form-item label="电话" prop="电话">
          <el-input v-model="form.电话"></el-input>
        </el-form-item>
        <el-form-item label="会员等级" prop="会员等级">
          <el-select v-model="form.会员等级">
            <el-option label="普通" value="普通"></el-option>
            <el-option label="黄金" value="黄金"></el-option>
            <el-option label="白金" value="白金"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="积分" prop="积分">
          <el-input-number v-model="form.积分" :min="0"></el-input-number>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSubmit">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'

// 数据列表
const members = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 搜索表单
const searchForm = reactive({
  会员ID: '',
  会员等级: ''
})

// 表单相关
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref(null)
const form = reactive({
  会员ID: '',
  姓名: '',
  电话: '',
  会员等级: '普通',
  积分: 0
})

// 表单验证规则
const rules = {
  姓名: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  电话: [{ required: true, message: '请输入电话', trigger: 'blur' }],
  会员等级: [{ required: true, message: '请选择会员等级', trigger: 'change' }],
  积分: [{ required: true, message: '请输入积分', trigger: 'blur' }]
}

// 获取会员等级对应的标签类型
const getMemberLevelTag = (level) => {
  const levelMap = {
    '普通': 'info',
    '黄金': 'warning',
    '白金': 'success'
  }
  return levelMap[level] || 'info'
}

// 获取会员列表
const fetchMembers = async () => {
  loading.value = true
  try {
    const response = await axios.get('http://localhost:3000/api/members', {
      params: {
        page: currentPage.value,
        limit: pageSize.value,
        会员ID: searchForm.会员ID,
        会员等级: searchForm.会员等级
      }
    })
    members.value = response.data.data
    total.value = response.data.pagination.total
  } catch (error) {
    ElMessage.error('获取会员列表失败')
  }
  loading.value = false
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
  fetchMembers()
}

// 重置搜索
const resetSearch = () => {
  Object.keys(searchForm).forEach(key => {
    searchForm[key] = ''
  })
  handleSearch()
}

// 新增会员
const handleAdd = () => {
  dialogTitle.value = '新增会员'
  Object.keys(form).forEach(key => {
    form[key] = key === '会员等级' ? '普通' : key === '积分' ? 0 : ''
  })
  dialogVisible.value = true
}

// 编辑会员
const handleEdit = (row) => {
  dialogTitle.value = '编辑会员'
  Object.keys(form).forEach(key => {
    form[key] = row[key]
  })
  dialogVisible.value = true
}

// 删除会员
const handleDelete = (row) => {
  ElMessageBox.confirm('确定要删除该会员吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await axios.delete(`http://localhost:3000/api/members/${row.会员ID}`)
      ElMessage.success('删除成功')
      fetchMembers()
    } catch (error) {
      ElMessage.error('删除失败')
    }
  })
}

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (form.会员ID) {
          await axios.put(`http://localhost:3000/api/members/${form.会员ID}`, form)
          ElMessage.success('更新成功')
        } else {
          await axios.post('http://localhost:3000/api/members', form)
          ElMessage.success('添加成功')
        }
        dialogVisible.value = false
        fetchMembers()
      } catch (error) {
        ElMessage.error(form.会员ID ? '更新失败' : '添加失败')
      }
    }
  })
}

// 分页相关
const handleSizeChange = (val) => {
  pageSize.value = val
  fetchMembers()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  fetchMembers()
}

// 初始化
onMounted(() => {
  fetchMembers()
})
</script>

<style scoped>
.members-container {
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.search-card {
  margin-bottom: 20px;
}

.search-form {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.table-card {
  margin-bottom: 20px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style> 