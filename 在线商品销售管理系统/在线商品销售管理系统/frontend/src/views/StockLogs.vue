<template>
  <div class="stock-logs-container">
    <div class="page-header">
      <h2>操作日志</h2>
    </div>

    <!-- 搜索栏 -->
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="商品ID">
          <el-input v-model="searchForm.商品ID" placeholder="请输入商品ID"></el-input>
        </el-form-item>
        <el-form-item label="变更类型">
          <el-select v-model="searchForm.变更类型" placeholder="请选择变更类型">
            <el-option label="全部" value=""></el-option>
            <el-option label="库存调整" value="库存调整"></el-option>
            <el-option label="采购入库" value="采购入库"></el-option>
            <el-option label="销售出库" value="销售出库"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="操作时间">
          <el-date-picker
            v-model="searchForm.时间范围"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 日志列表 -->
    <el-card class="table-card">
      <el-table :data="stockLogs" style="width: 100%" v-loading="loading">
        <el-table-column prop="变更ID" label="明细ID" width="80"></el-table-column>
        <el-table-column prop="商品ID" label="商品ID" width="80"></el-table-column>
        <el-table-column prop="商品名称" label="商品名称">
          <template #default="scope">
            {{ scope.row.商品名称 || scope.row.Product?.名称 || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="变更类型" label="变更类型">
          <template #default="scope">
            <el-tag :type="getOperationTypeTag(scope.row.变更类型)" effect="dark">
              {{ scope.row.变更类型 }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="变更数量" label="变更数量"></el-table-column>
        <el-table-column prop="变更时间" label="变更时间">
          <template #default="scope">
            {{ formatDate(scope.row.变更时间) }}
          </template>
        </el-table-column>
        <el-table-column prop="操作人" label="操作人"></el-table-column>
        <el-table-column prop="备注" label="备注"></el-table-column>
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
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'

// 数据列表
const stockLogs = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 搜索表单
const searchForm = reactive({
  商品ID: '',
  变更类型: '',
  时间范围: []
})

// 获取操作日志列表
const fetchStockLogs = async () => {
  loading.value = true
  try {
    const response = await axios.get('http://localhost:3000/api/stock-logs', {
      params: {
        page: currentPage.value,
        limit: pageSize.value,
        商品ID: searchForm.商品ID,
        变更类型: searchForm.变更类型,
        startDate: searchForm.时间范围?.[0],
        endDate: searchForm.时间范围?.[1]
      }
    })
    stockLogs.value = response.data.data
    total.value = response.data.pagination.total
  } catch (error) {
    ElMessage.error('获取操作日志失败')
  }
  loading.value = false
}

// 获取操作类型对应的标签类型
const getOperationTypeTag = (type) => {
  const typeMap = {
    '库存调整': 'info',
    '采购入库': 'success',
    '销售出库': 'warning'
  }
  return typeMap[type] || 'info'
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
  fetchStockLogs()
}

// 重置搜索
const resetSearch = () => {
  Object.keys(searchForm).forEach(key => {
    searchForm[key] = key === '时间范围' ? [] : ''
  })
  handleSearch()
}

// 分页相关
const handleSizeChange = (val) => {
  pageSize.value = val
  fetchStockLogs()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  fetchStockLogs()
}

// 格式化日期函数
const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

// 初始化
onMounted(() => {
  fetchStockLogs()
})
</script>

<style scoped>
.stock-logs-container {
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