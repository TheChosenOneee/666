<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <div class="dashboard-container">
    <h2 class="page-title">数据统计仪表盘</h2>

    <!-- 关键指标卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6">
        <StatisticsCard
          title="今日销售额"
          :value="`¥${dashboardData.todaySales}`"
          icon="Money"
          color="#67C23A"
        />
      </el-col>
      <el-col :span="6">
        <StatisticsCard
          title="今日订单数"
          :value="dashboardData.todayOrders"
          icon="Document"
          color="#409EFF"
        />
      </el-col>
      <el-col :span="6">
        <StatisticsCard
          title="客户总数"
          :value="dashboardData.totalCustomers"
          icon="User"
          color="#E6A23C"
        />
      </el-col>
      <el-col :span="6">
        <StatisticsCard
          title="低库存商品"
          :value="dashboardData.lowStockProducts"
          icon="Warning"
          color="#F56C6C"
          :clickable="true"
          @click="showLowStockProducts"
        />
      </el-col>
    </el-row>

    <el-row :gutter="20" class="stats-row">
      <el-col :span="6">
        <StatisticsCard
          title="待发货订单"
          :value="dashboardData.pendingOrders"
          icon="Clock"
          color="#909399"
          :clickable="true"
          @click="goToPendingOrders"
        />
      </el-col>
    </el-row>

    <!-- 销售趋势图表 -->
    <el-card class="chart-card">
      <template #header>
        <div class="card-header">
          <h3>销售趋势</h3>
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            @change="fetchSalesTrend"
          />
        </div>
      </template>
      <div ref="salesChartRef" style="width: 100%; height: 400px;"></div>
    </el-card>

    <!-- 商品销量排行 -->
    <el-card class="chart-card">
      <template #header>
        <div class="card-header">
          <h3>商品销量排行 TOP 10</h3>
        </div>
      </template>
      <el-table :data="topProducts" stripe>
        <el-table-column type="index" label="排名" width="80" />
        <el-table-column prop="名称" label="商品名称" />
        <el-table-column prop="品牌" label="品牌" width="150" />
        <el-table-column prop="销量" label="销量" width="120" align="right" />
        <el-table-column prop="销售额" label="销售额" width="150" align="right">
          <template #default="scope">
            ¥{{ parseFloat(scope.row.销售额).toFixed(2) }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 低库存商品对话框 -->
    <el-dialog
      v-model="lowStockDialogVisible"
      title="低库存商品列表"
      width="800px"
    >
      <el-alert
        v-if="lowStockProductsList.length === 0"
        title="暂无低库存商品"
        type="success"
        :closable="false"
        style="margin-bottom: 20px;"
      />
      <el-table v-else :data="lowStockProductsList" stripe>
        <el-table-column prop="商品ID" label="商品ID" width="100" />
        <el-table-column prop="名称" label="商品名称" />
        <el-table-column prop="库存量" label="当前库存" width="120" align="right">
          <template #default="scope">
            <span class="low-stock-text">{{ scope.row.库存量 }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="库存预警阈值" label="预警阈值" width="120" align="right" />
        <el-table-column prop="状态" label="状态" width="100" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.状态 === '在售' ? 'success' : 'info'">
              {{ scope.row.状态 }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import * as echarts from 'echarts'
import StatisticsCard from '../components/StatisticsCard.vue'

const router = useRouter()
const salesChartRef = ref(null)
let salesChart = null

const dashboardData = ref({
  todaySales: '0.00',
  todayOrders: 0,
  totalCustomers: 0,
  lowStockProducts: 0,
  pendingOrders: 0,
  lowStockProductsList: []
})

const dateRange = ref([])
const topProducts = ref([])
const lowStockDialogVisible = ref(false)
const lowStockProductsList = ref([])

// 获取仪表盘数据
const fetchDashboardData = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/statistics/dashboard')
    const data = response.data.data
    dashboardData.value = {
      todaySales: data.今日销售额 || '0.00',
      todayOrders: data.今日订单数 || 0,
      totalCustomers: data.总客户数 || 0,
      lowStockProducts: data.低库存商品数 || 0,
      pendingOrders: data.待发货订单数 || 0,
      lowStockProductsList: data.低库存商品列表 || []
    }
  } catch (error) {
    console.error('获取仪表盘数据失败:', error)
    ElMessage.error('获取仪表盘数据失败')
  }
}

// 获取销售趋势
const fetchSalesTrend = async () => {
  try {
    const params = {}
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }

    const response = await axios.get('http://localhost:3000/api/statistics/sales-trend', { params })
    const data = response.data.data

    // 渲染图表
    if (salesChart) {
      const dates = data.map(item => item.日期)
      const sales = data.map(item => parseFloat(item.销售额))
      const orders = data.map(item => item.订单数)

      salesChart.setOption({
        tooltip: {
          trigger: 'axis'
        },
        legend: {
          data: ['销售额', '订单数']
        },
        xAxis: {
          type: 'category',
          data: dates
        },
        yAxis: [
          {
            type: 'value',
            name: '销售额 (元)',
            position: 'left'
          },
          {
            type: 'value',
            name: '订单数',
            position: 'right'
          }
        ],
        series: [
          {
            name: '销售额',
            type: 'line',
            data: sales,
            smooth: true,
            itemStyle: { color: '#67C23A' }
          },
          {
            name: '订单数',
            type: 'bar',
            yAxisIndex: 1,
            data: orders,
            itemStyle: { color: '#409EFF' }
          }
        ]
      })
    }
  } catch (error) {
    console.error('获取销售趋势失败:', error)
    ElMessage.error('获取销售趋势失败')
  }
}

// 获取商品销量排行
const fetchTopProducts = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/statistics/top-products', {
      params: { limit: 10 }
    })
    topProducts.value = response.data.data
  } catch (error) {
    console.error('获取商品销量排行失败:', error)
    ElMessage.error('获取商品销量排行失败')
  }
}

// 显示低库存商品
const showLowStockProducts = () => {
  // 使用从仪表盘API获取的低库存商品列表
  lowStockProductsList.value = dashboardData.value.lowStockProductsList
  lowStockDialogVisible.value = true
}

// 跳转到待发货订单（已付款状态）
const goToPendingOrders = () => {
  router.push('/orders?status=已付款')
}

// 初始化图表
const initChart = () => {
  if (salesChartRef.value) {
    salesChart = echarts.init(salesChartRef.value)
  }
}

// 设置默认日期范围（最近7天）
const setDefaultDateRange = () => {
  const end = new Date()
  const start = new Date()
  start.setDate(start.getDate() - 6)
  
  dateRange.value = [
    start.toISOString().split('T')[0],
    end.toISOString().split('T')[0]
  ]
}

onMounted(async () => {
  await fetchDashboardData()
  initChart()
  setDefaultDateRange()
  await fetchSalesTrend()
  await fetchTopProducts()
})

onBeforeUnmount(() => {
  if (salesChart) {
    salesChart.dispose()
  }
})
</script>

<style scoped>
.dashboard-container {
  padding: 20px;
}

.page-title {
  margin: 0 0 20px 0;
  font-size: 24px;
  color: #303133;
}

.stats-row {
  margin-bottom: 20px;
}

.chart-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h3 {
  margin: 0;
  font-size: 18px;
  color: #303133;
}

.low-stock-text {
  color: #f56c6c;
  font-weight: 600;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .stats-row .el-col {
    margin-bottom: 15px;
  }
}
</style>
