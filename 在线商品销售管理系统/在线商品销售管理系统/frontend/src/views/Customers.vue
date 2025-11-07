<template>
  <div class="customers-container">
    <div class="page-header">
      <h2>客户管理</h2>
    </div>

    <!-- 搜索栏 -->
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="客户ID">
          <el-input v-model="searchForm.客户ID" placeholder="请输入客户ID"></el-input>
        </el-form-item>
        <el-form-item label="联系电话">
          <el-input v-model="searchForm.联系电话" placeholder="请输入联系电话"></el-input>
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

    <!-- 客户列表 -->
    <el-card class="table-card">
      <el-table :data="customers" style="width: 100%" v-loading="loading">
        <el-table-column prop="客户ID" label="客户ID" width="80"></el-table-column>
        <el-table-column prop="姓名" label="客户名称"></el-table-column>
        <el-table-column prop="联系电话" label="联系电话"></el-table-column>
        <el-table-column prop="会员等级" label="会员等级">
          <template #default="scope">
            <el-tag :type="getMemberLevelType(scope.row.会员等级)" :style="{ backgroundColor: getMemberLevelColor(scope.row.会员等级), borderColor: getMemberLevelColor(scope.row.会员等级), color: '#fff' }">
              {{ scope.row.会员等级 }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="电子邮箱" label="电子邮箱"></el-table-column>
        <el-table-column prop="地址" label="地址"></el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="scope">
            <el-button size="small" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(scope.row)">删除</el-button>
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

    <!-- 编辑客户对话框 -->
    <el-dialog
      title="编辑客户"
      v-model="dialogVisible"
      width="500px"
    >
      <el-form :model="customerForm" :rules="rules" ref="customerFormRef" label-width="100px">
        <el-form-item label="客户名称" prop="姓名">
          <el-input v-model="customerForm.姓名"></el-input>
        </el-form-item>
        <el-form-item label="联系电话" prop="联系电话">
          <el-input v-model="customerForm.联系电话"></el-input>
        </el-form-item>
        <el-form-item label="会员等级" prop="会员等级">
          <el-select v-model="customerForm.会员等级">
            <el-option label="普通" value="普通"></el-option>
            <el-option label="黄金" value="黄金"></el-option>
            <el-option label="白金" value="白金"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="电子邮箱" prop="电子邮箱">
          <el-input v-model="customerForm.电子邮箱"></el-input>
        </el-form-item>
        <el-form-item label="地址" prop="地址">
          <el-input v-model="customerForm.地址"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitForm">确定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: 'CustomerManagement'
}
</script>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'

// 数据列表
const customers = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 搜索表单
const searchForm = reactive({
  客户ID: '',
  联系电话: '',
  会员等级: ''
})

// 对话框相关
const dialogVisible = ref(false)
const customerFormRef = ref(null)
const customerForm = reactive({
  客户ID: '',
  姓名: '',
  联系电话: '',
  会员等级: '普通',
  电子邮箱: '',
  地址: '',
})

// 表单验证规则
const rules = {
  姓名: [{ required: true, message: '请输入客户名称', trigger: 'blur' }],
  联系电话: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  会员等级: [{ required: true, message: '请选择会员等级', trigger: 'change' }]
}

// 获取客户列表
const fetchCustomers = async () => {
  loading.value = true
  try {
    const response = await axios.get('http://localhost:3000/api/customers', {
      params: {
        page: currentPage.value,
        limit: pageSize.value,
        customerId: searchForm.客户ID,
        phone: searchForm.联系电话,
        level: searchForm.会员等级
      }
    })
    customers.value = response.data.data
    total.value = response.data.pagination.total
  } catch (error) {
    ElMessage.error('获取客户列表失败')
  }
  loading.value = false
}

// 获取会员等级对应的标签类型
const getMemberLevelType = (level) => {
  const levelMap = {
    '普通': 'info',    // 普通会员显示灰色
    '黄金': 'warning',  // 黄金会员显示黄色
    '白金': 'success'   // 白金会员显示绿色
  }
  return levelMap[level] || 'info'
}

// 获取会员等级对应的颜色值
const getMemberLevelColor = (level) => {
  const colorMap = {
    '普通': '#909399', // info 对应的灰色
    '黄金': '#E6A23C', // warning 对应的黄色
    '白金': '#67C23A'  // success 对应的绿色
  }
  return colorMap[level] || '#909399'
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
  fetchCustomers()
}

// 重置搜索
const resetSearch = () => {
  Object.keys(searchForm).forEach(key => {
    searchForm[key] = ''
  })
  handleSearch()
}

// 编辑客户
const handleEdit = (row) => {
  Object.keys(customerForm).forEach(key => {
    customerForm[key] = row[key] || ''
  })
  dialogVisible.value = true
}

// 删除客户
const handleDelete = (row) => {
  ElMessageBox.confirm('确定要删除该客户吗？', '提示', {
    type: 'warning',
    confirmButtonText: '确定',
    cancelButtonText: '取消'
  }).then(async () => {
    try {
      await axios.delete(`http://localhost:3000/api/customers/${row.客户ID}`)
      ElMessage.success('删除成功')
      fetchCustomers()
    } catch (error) {
      console.error('删除客户失败:', error)
      const errorMessage = error.response?.data?.details || error.response?.data?.error || '删除失败'
      ElMessage.error(errorMessage)
    }
  }).catch((error) => {
    if (error !== 'cancel') {
      ElMessage.error('操作失败')
    }
  })
}

// 提交表单
const submitForm = async () => {
  if (!customerFormRef.value) return
  await customerFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        await axios.put(`http://localhost:3000/api/customers/${customerForm.客户ID}`, customerForm)
        ElMessage.success('更新成功')
        dialogVisible.value = false
        fetchCustomers()
      } catch (error) {
        ElMessage.error('更新失败')
      }
    }
  })
}

// 分页相关
const handleSizeChange = (val) => {
  pageSize.value = val
  fetchCustomers()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  fetchCustomers()
}

// 初始化
onMounted(() => {
  fetchCustomers()
})
</script>

<style scoped>
.customers-container {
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
</style> 