<template>
  <div class="customer-orders-container">
    <el-card class="page-header-card">
      <h2>我的订单</h2>
    </el-card>

    <!-- 筛选栏 -->
    <el-card class="filter-card">
      <el-form :inline="true" :model="filterForm" class="filter-form">
        <el-form-item label="订单状态">
          <el-select v-model="filterForm.status" placeholder="全部状态" clearable @change="fetchOrders">
            <el-option label="全部" value=""></el-option>
            <el-option label="已付款" value="已付款"></el-option>
            <el-option label="已发货" value="已发货"></el-option>
            <el-option label="已完成" value="已完成"></el-option>
            <el-option label="已取消" value="已取消"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="filterForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            @change="fetchOrders"
          />
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 订单列表 -->
    <el-card class="table-card">
      <el-table :data="orders" style="width: 100%" v-loading="loading">
        <el-table-column prop="订单ID" label="订单号" width="100"></el-table-column>
        <el-table-column prop="订单金额" label="订单金额">
          <template #default="scope">
            ¥{{ scope.row.订单金额 || '0.00' }}
          </template>
        </el-table-column>
        <el-table-column prop="订单状态" label="状态">
          <template #default="scope">
            <el-tag :type="getOrderStatusType(scope.row.订单状态)" effect="dark">
              {{ scope.row.订单状态 }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="下单时间" label="下单时间">
          <template #default="scope">
            {{ formatDate(scope.row.下单时间) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280">
          <template #default="scope">
            <el-button size="small" @click="handleViewOrder(scope.row)">查看</el-button>
            <el-button 
              size="small" 
              type="primary" 
              @click="handleEditOrderAddress(scope.row)"
              :disabled="scope.row.订单状态 !== '已付款'"
            >
              修改地址
            </el-button>
            <el-button 
              size="small" 
              type="danger" 
              @click="handleCancelOrder(scope.row)"
              :disabled="scope.row.订单状态 !== '已付款'"
            >
              取消订单
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[5, 10, 20, 50]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 修改订单地址对话框 -->
    <el-dialog
      title="修改订单配送地址"
      v-model="orderAddressDialogVisible"
      width="500px"
    >
      <el-form :model="orderAddressForm" :rules="orderAddressRules" ref="orderAddressFormRef" label-width="100px">
        <el-form-item label="订单号">
          <span>{{ orderAddressForm.订单ID }}</span>
        </el-form-item>
        <el-form-item label="配送地址" prop="配送地址">
          <el-input type="textarea" v-model="orderAddressForm.配送地址" :rows="3"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="orderAddressDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitOrderAddressForm">确定</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 查看订单详情对话框 -->
    <el-dialog
      title="订单详情"
      v-model="viewDialogVisible"
      width="800px"
    >
      <el-descriptions :column="2" border>
        <el-descriptions-item label="订单ID" :span="2">{{ viewOrder.订单ID }}</el-descriptions-item>
        <el-descriptions-item label="客户姓名">{{ customerInfo.姓名 }}</el-descriptions-item>
        <el-descriptions-item label="订单状态">
          <el-tag :type="getOrderStatusType(viewOrder.订单状态)" effect="dark">
            {{ viewOrder.订单状态 }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="下单时间">{{ formatDate(viewOrder.下单时间) }}</el-descriptions-item>
        <el-descriptions-item label="订单总金额">
          ¥{{ viewOrder.OrderDetails?.reduce((sum, item) => sum + parseFloat(item.小计 || 0), 0).toFixed(2) }}
        </el-descriptions-item>
        <el-descriptions-item label="支付方式">{{ viewOrder.支付方式 }}</el-descriptions-item>
        <el-descriptions-item label="配送地址" :span="2">{{ viewOrder.配送地址 }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ customerInfo.联系电话 }}</el-descriptions-item>
        <el-descriptions-item label="备注" :span="2">{{ viewOrder.备注 || '无' }}</el-descriptions-item>
      </el-descriptions>

      <!-- 订单商品列表 -->
      <div class="order-items" style="margin-top: 20px;">
        <h3>订单商品</h3>
        <el-table :data="viewOrder.OrderDetails" border style="width: 100%">
          <el-table-column label="商品图片" width="100">
            <template #default="scope">
              <el-image
                v-if="scope.row.Product?.图片路径"
                :src="getImageUrl(scope.row.Product.图片路径)"
                :preview-src-list="[getImageUrl(scope.row.Product.图片路径)]"
                fit="cover"
                style="width: 60px; height: 60px; border-radius: 4px;"
                :preview-teleported="true"
              />
              <div v-else class="no-image">无图片</div>
            </template>
          </el-table-column>
          <el-table-column prop="商品ID" label="商品ID" width="100"></el-table-column>
          <el-table-column label="商品名称">
            <template #default="scope">
              {{ scope.row.Product?.名称 || '未知商品' }}
            </template>
          </el-table-column>
          <el-table-column label="品牌" width="120">
            <template #default="scope">
              {{ scope.row.Product?.品牌 || '-' }}
            </template>
          </el-table-column>
          <el-table-column prop="数量" label="数量" width="100"></el-table-column>
          <el-table-column prop="成交价" label="单价" width="120">
            <template #default="scope">
              ¥{{ scope.row.成交价 }}
            </template>
          </el-table-column>
          <el-table-column label="小计" width="120">
            <template #default="scope">
              ¥{{ (scope.row.数量 * parseFloat(scope.row.成交价 || 0)).toFixed(2) }}
            </template>
          </el-table-column>
        </el-table>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="viewDialogVisible = false">关闭</el-button>
          <el-button 
            type="primary" 
            @click="handleEditOrderAddress(viewOrder)"
            :disabled="viewOrder.订单状态 !== '待处理'"
          >
            修改地址
          </el-button>
          <el-button 
            type="danger" 
            @click="handleCancelOrder(viewOrder)"
            :disabled="viewOrder.订单状态 !== '待处理'"
          >
            取消订单
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import axios from 'axios'

// 响应式数据
const loading = ref(false)
const orders = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(5)
const customerInfo = ref({})

const filterForm = ref({
  status: '',
  dateRange: null
})

// 订单地址修改对话框相关
const orderAddressDialogVisible = ref(false)
const orderAddressFormRef = ref(null)
const orderAddressForm = reactive({
  订单ID: '',
  配送地址: ''
})

// 订单地址表单验证规则
const orderAddressRules = {
  配送地址: [{ required: true, message: '请输入配送地址', trigger: 'blur' }]
}

// 查看订单对话框相关
const viewDialogVisible = ref(false)
const viewOrder = reactive({
  订单ID: '',
  客户ID: '',
  订单状态: '',
  下单时间: '',
  订单总金额: 0,
  支付方式: '',
  配送地址: '',
  备注: '',
  OrderDetails: []
})

// 获取客户信息
const fetchCustomerInfo = async () => {
  try {
    const userData = JSON.parse(localStorage.getItem('user') || 'null')
    if (!userData || !userData.客户ID) {
      return
    }

    const response = await axios.get(`http://localhost:3000/api/customers/${userData.客户ID}`)
    if (response.data && response.data.data) {
      customerInfo.value = response.data.data
    }
  } catch (error) {
    console.error('获取客户信息失败:', error)
  }
}

// 获取订单列表
const fetchOrders = async () => {
  loading.value = true
  try {
    const userStr = localStorage.getItem('user')
    if (!userStr) {
      ElMessage.error('请先登录')
      return
    }
    
    const user = JSON.parse(userStr)
    const params = {
      customerId: user.客户ID,
      page: currentPage.value,
      limit: pageSize.value
    }
    
    if (filterForm.value.status) {
      params.status = filterForm.value.status
    }
    
    if (filterForm.value.dateRange && filterForm.value.dateRange.length === 2) {
      params.startDate = filterForm.value.dateRange[0]
      params.endDate = filterForm.value.dateRange[1]
    }
    
    const response = await axios.get('http://localhost:3000/api/orders', { params })
    
    if (response.data && response.data.data) {
      // 处理订单数据，计算订单金额
      orders.value = response.data.data.map(order => {
        // 优先使用后端返回的订单金额
        let orderAmount = parseFloat(order.订单金额 || 0)
        
        // 如果订单金额为0，则尝试从明细计算
        if (orderAmount === 0 && order.OrderDetails && order.OrderDetails.length > 0) {
          orderAmount = order.OrderDetails.reduce((sum, item) => {
            const itemTotal = item.小计 ? parseFloat(item.小计) : (item.数量 * item.成交价)
            return sum + itemTotal
          }, 0)
        }
        
        return {
          ...order,
          订单金额: orderAmount.toFixed(2)
        }
      })
      
      total.value = response.data.total || response.data.pagination?.total || 0
      console.log('订单数据:', response.data)
      console.log('总数:', total.value)
    } else {
      orders.value = []
      total.value = 0
    }
  } catch (error) {
    console.error('获取订单失败:', error)
    ElMessage.error('获取订单失败')
    orders.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

// 编辑订单地址
const handleEditOrderAddress = (order) => {
  orderAddressForm.订单ID = order.订单ID
  orderAddressForm.配送地址 = order.配送地址 || ''
  orderAddressDialogVisible.value = true
}

// 提交订单地址修改
const submitOrderAddressForm = async () => {
  if (!orderAddressFormRef.value) return
  
  await orderAddressFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const orderData = {
          salesOrder: {  // 明确指定更新SalesOrder表
            配送地址: orderAddressForm.配送地址
          }
        }
        
        await axios.put(`http://localhost:3000/api/orders/${orderAddressForm.订单ID}`, orderData)
        
        // 更新本地订单数据
        const orderIndex = orders.value.findIndex(o => o.订单ID === orderAddressForm.订单ID)
        if (orderIndex !== -1) {
          orders.value[orderIndex].配送地址 = orderAddressForm.配送地址
        }
        
        // 如果当前正在查看该订单，也更新查看订单的数据
        if (viewDialogVisible.value && viewOrder.订单ID === orderAddressForm.订单ID) {
          viewOrder.配送地址 = orderAddressForm.配送地址
        }
        
        ElMessage.success('订单配送地址更新成功')
        orderAddressDialogVisible.value = false
      } catch (error) {
        console.error('更新订单地址失败:', error)
        ElMessage.error('更新订单地址失败')
      }
    }
  })
}

// 查看订单详情
const handleViewOrder = async (row) => {
  try {
    // 获取订单详情
    const response = await axios.get(`http://localhost:3000/api/orders/${row.订单ID}`)
    const orderData = response.data.data
    
    // 更新查看订单数据
    Object.assign(viewOrder, orderData)
    
    viewDialogVisible.value = true
  } catch (error) {
    console.error('获取订单详情失败:', error)
    ElMessage.error('获取订单详情失败')
  }
}

// 获取订单状态对应的标签类型
const getOrderStatusType = (status) => {
  const statusMap = {
    '已付款': 'success',
    '已发货': 'primary',
    '已完成': 'info',
    '已取消': 'danger'
  }
  return statusMap[status] || 'info'
}

// 分页相关
const handleSizeChange = (val) => {
  pageSize.value = val
  fetchOrders()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  fetchOrders()
}

// 格式化日期函数
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

// 取消订单
const handleCancelOrder = async (order) => {
  try {
    // 确认对话框
    await ElMessageBox.confirm(
      `确定要取消订单 ${order.订单ID} 吗？取消后将恢复商品库存。`,
      '取消订单',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
  } catch (error) {
    // 用户点击了取消按钮，直接返回，不显示错误
    return
  }
  
  try {
    const userStr = localStorage.getItem('user')
    if (!userStr) {
      ElMessage.error('请先登录')
      return
    }
    
    const user = JSON.parse(userStr)
    
    // 调用取消订单API
    await axios.put(`http://localhost:3000/api/customer/orders/${order.订单ID}/cancel`, {
      customerId: user.客户ID
    })
    
    ElMessage.success('订单已取消，库存已恢复')
    
    // 关闭详情对话框（如果打开的话）
    if (viewDialogVisible.value) {
      viewDialogVisible.value = false
    }
    
    // 刷新订单列表
    await fetchOrders()
  } catch (error) {
    console.error('取消订单失败:', error)
    ElMessage.error(error.response?.data?.details || '取消订单失败')
  }
}

// 获取图片URL
const getImageUrl = (imagePath) => {
  if (!imagePath) return ''
  // 如果是完整的URL，直接返回
  if (imagePath.startsWith('http')) {
    return imagePath
  }
  // 否则拼接服务器地址
  return `http://localhost:3000${imagePath.startsWith('/') ? '' : '/'}${imagePath}`
}

// 初始化
onMounted(() => {
  fetchCustomerInfo()
  fetchOrders()
})
</script>

<style scoped>
.customer-orders-container {
  padding: 20px;
}

.page-header-card {
  margin-bottom: 20px;
}

.filter-card {
  margin-bottom: 20px;
}

.filter-form {
  margin: 0;
}

.table-card {
  margin-bottom: 20px;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.order-items {
  margin-top: 20px;
}

.order-items h3 {
  margin-bottom: 16px;
  color: #303133;
}

.no-image {
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f7fa;
  color: #909399;
  font-size: 12px;
  border-radius: 4px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .customer-orders-container {
    padding: 10px;
  }
  
  .filter-form {
    flex-direction: column;
  }
  
  .filter-form .el-form-item {
    margin-right: 0;
    margin-bottom: 10px;
  }
}
</style>