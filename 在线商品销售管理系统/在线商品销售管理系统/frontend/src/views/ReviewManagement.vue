<template>
  <div class="review-management-container">
    <div class="page-header">
      <h2>评价管理</h2>
    </div>

    <!-- 筛选栏 -->
    <el-card class="filter-card">
      <el-form :inline="true" :model="filterForm" class="filter-form">
        <el-form-item label="商品ID">
          <el-input v-model="filterForm.商品ID" placeholder="请输入商品ID" clearable></el-input>
        </el-form-item>
        <el-form-item label="评分">
          <el-select v-model="filterForm.评分" placeholder="请选择评分" clearable>
            <el-option label="全部" :value="null"></el-option>
            <el-option label="5星" :value="5"></el-option>
            <el-option label="4星" :value="4"></el-option>
            <el-option label="3星" :value="3"></el-option>
            <el-option label="2星" :value="2"></el-option>
            <el-option label="1星" :value="1"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 评价列表 -->
    <el-card class="table-card">
      <el-table :data="reviews" style="width: 100%" v-loading="loading">
        <el-table-column prop="评价ID" label="评价ID" width="100"></el-table-column>
        <el-table-column prop="商品ID" label="商品ID" width="100"></el-table-column>
        <el-table-column prop="Product.名称" label="商品名称" min-width="150"></el-table-column>
        <el-table-column prop="Customer.姓名" label="客户姓名" width="120"></el-table-column>
        <el-table-column prop="评分" label="评分" width="150" align="center">
          <template #default="scope">
            <el-rate 
              :model-value="scope.row.评分" 
              disabled 
              show-score 
              text-color="#ff9900"
              :max="5"
            />
          </template>
        </el-table-column>
        <el-table-column prop="评价内容" label="评价内容" min-width="200">
          <template #default="scope">
            <div class="review-content">
              {{ scope.row.评价内容 || '无评价内容' }}
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="评价时间" label="评价时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.评价时间) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="scope">
            <el-button 
              size="small" 
              type="danger" 
              @click="handleDelete(scope.row)"
              :loading="scope.row.deleting"
            >
              删除
            </el-button>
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

    <!-- 统计信息 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-title">总评价数</div>
            <div class="stat-value">{{ total }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-title">平均评分</div>
            <div class="stat-value">{{ averageRating }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-title">好评率</div>
            <div class="stat-value">{{ goodRatingRate }}%</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-title">今日评价</div>
            <div class="stat-value">{{ todayReviews }}</div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'

// 数据列表
const reviews = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 筛选表单
const filterForm = reactive({
  商品ID: '',
  评分: null
})

// 统计数据
const averageRating = ref(0)
const todayReviews = ref(0)

// 计算好评率（4星及以上）
const goodRatingRate = computed(() => {
  if (reviews.value.length === 0) return 0
  const goodReviews = reviews.value.filter(review => review.评分 >= 4).length
  return ((goodReviews / reviews.value.length) * 100).toFixed(1)
})

// 获取评价列表
const fetchReviews = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      limit: pageSize.value
    }
    
    if (filterForm.商品ID) {
      params.商品ID = filterForm.商品ID
    }
    if (filterForm.评分) {
      params.评分 = filterForm.评分
    }

    console.log('发送请求参数:', params)
    const response = await axios.get('http://localhost:3000/api/reviews', { params })
    console.log('收到响应:', response.data)
    
    reviews.value = response.data.data.map(review => {
      console.log('评价数据:', {
        评价ID: review.评价ID,
        评分: review.评分,
        评分类型: typeof review.评分
      })
      return {
        ...review,
        评分: Number(review.评分), // 确保评分是数字类型
        deleting: false
      }
    })
    total.value = response.data.pagination.total
    averageRating.value = response.data.averageRating || 0
    
    console.log('评价列表:', reviews.value)
  } catch (error) {
    console.error('获取评价列表失败:', error)
    ElMessage.error('获取评价列表失败')
  }
  loading.value = false
}

// 获取今日评价数
const fetchTodayReviews = async () => {
  try {
    const today = new Date().toISOString().split('T')[0]
    const response = await axios.get('http://localhost:3000/api/reviews', {
      params: {
        startDate: today,
        endDate: today,
        limit: 1000
      }
    })
    todayReviews.value = response.data.pagination.total
  } catch (error) {
    console.error('获取今日评价数失败:', error)
  }
}

// 删除评价
const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这条评价吗？删除后无法恢复。',
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    row.deleting = true
    
    try {
      await axios.delete(`http://localhost:3000/api/reviews/${row.评价ID}`, {
        data: { userRole: '管理' }
      })
      
      ElMessage.success('评价删除成功')
      await fetchReviews()
    } catch (error) {
      console.error('删除评价失败:', error)
      ElMessage.error('删除评价失败: ' + (error.response?.data?.details || error.message))
    } finally {
      row.deleting = false
    }
  } catch (error) {
    // 用户点击取消，不做任何处理
    if (error !== 'cancel') {
      console.error('未知错误:', error)
    }
  }
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
  fetchReviews()
}

// 重置搜索
const resetSearch = () => {
  filterForm.商品ID = ''
  filterForm.评分 = null
  handleSearch()
}

// 分页相关
const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
  fetchReviews()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  fetchReviews()
}

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

onMounted(() => {
  fetchReviews()
  fetchTodayReviews()
})
</script>

<style scoped>
.review-management-container {
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.filter-card {
  margin-bottom: 20px;
}

.filter-form {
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

.review-content {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stats-row {
  margin-top: 20px;
}

.stat-card {
  text-align: center;
}

.stat-content {
  padding: 20px;
}

.stat-title {
  font-size: 14px;
  color: #909399;
  margin-bottom: 10px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}
</style>