<template>
  <div class="customer-profile-container">
    <div class="page-header">
      <h2>个人中心</h2>
    </div>

    <!-- 客户信息卡片 -->
    <el-card class="info-card" v-loading="loading">
      <template #header>
        <div class="card-header">
          <h3>账号信息</h3>
          <el-button type="primary" size="small" @click="handleEditProfile">修改信息</el-button>
        </div>
      </template>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="姓名">{{ customerInfo.姓名 }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ customerInfo.联系电话 }}</el-descriptions-item>
        <el-descriptions-item label="电子邮箱">{{ customerInfo.电子邮箱 }}</el-descriptions-item>
        <el-descriptions-item label="会员等级">
          <el-tag :type="getMemberLevelType(customerInfo.会员等级)" :style="{ backgroundColor: getMemberLevelColor(customerInfo.会员等级), borderColor: getMemberLevelColor(customerInfo.会员等级), color: '#fff' }">
            {{ customerInfo.会员等级 }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="地址" :span="2">{{ customerInfo.地址 }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <!-- 订单列表卡片 -->
    <el-card class="orders-card" v-loading="ordersLoading">
      <template #header>
        <div class="card-header">
          <h3>我的订单</h3>
        </div>
      </template>

      <!-- 订单列表 -->
      <el-table :data="orders" style="width: 100%">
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
        <el-table-column label="操作" width="180">
          <template #default="scope">
            <el-button size="small" @click="handleViewOrder(scope.row)">查看</el-button>
            <el-button size="small" type="primary" @click="handleEditOrderAddress(scope.row)">修改地址</el-button>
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

    <!-- 修改个人信息对话框 -->
    <el-dialog
      title="修改个人信息"
      v-model="dialogVisible"
      width="500px"
    >
      <el-form :model="profileForm" :rules="profileRules" ref="profileFormRef" label-width="100px">
        <el-form-item label="姓名" prop="姓名">
          <el-input v-model="profileForm.姓名" placeholder="请输入姓名"></el-input>
        </el-form-item>
        <el-form-item label="联系电话" prop="联系电话">
          <el-input v-model="profileForm.联系电话" placeholder="请输入联系电话"></el-input>
        </el-form-item>
        <el-form-item label="地址" prop="地址">
          <el-input type="textarea" v-model="profileForm.地址" :rows="3" placeholder="请输入地址"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitProfileForm">确定</el-button>
        </span>
      </template>
    </el-dialog>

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
          <el-table-column prop="商品ID" label="商品ID" width="100"></el-table-column>
          <el-table-column prop="商品名称" label="商品名称"></el-table-column>
          <el-table-column prop="条形码" label="条形码" width="150"></el-table-column>
          <el-table-column prop="数量" label="数量" width="100"></el-table-column>
          <el-table-column prop="成交价" label="单价" width="120">
            <template #default="scope">
              ¥{{ scope.row.成交价 }}
            </template>
          </el-table-column>
          <el-table-column prop="小计" label="小计" width="120">
            <template #default="scope">
              ¥{{ parseFloat(scope.row.小计 || 0).toFixed(2) }}
            </template>
          </el-table-column>
        </el-table>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="viewDialogVisible = false">关闭</el-button>
          <el-button type="primary" @click="handleEditOrderAddress(viewOrder)">修改地址</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: 'CustomerProfile'
}
</script>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import { useRouter } from 'vue-router'

const router = useRouter()
const loading = ref(false)
const ordersLoading = ref(false)
const customerInfo = ref({})
const orders = ref([])
const currentPage = ref(1)
const pageSize = ref(5)
const total = ref(0)

// 对话框相关
const dialogVisible = ref(false)
const profileFormRef = ref(null)
const profileForm = reactive({
  姓名: '',
  联系电话: '',
  地址: ''
})

// 个人信息表单验证规则
const profileRules = {
  姓名: [
    { required: true, message: '请输入姓名', trigger: 'blur' },
    { min: 2, max: 20, message: '姓名长度在 2 到 20 个字符', trigger: 'blur' }
  ],
  联系电话: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }
  ],
  地址: [
    { required: true, message: '请输入地址', trigger: 'blur' },
    { min: 5, max: 200, message: '地址长度在 5 到 200 个字符', trigger: 'blur' }
  ]
}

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
  loading.value = true
  try {
    // 从localStorage获取用户信息
    const userData = JSON.parse(localStorage.getItem('user') || 'null')
    if (!userData || !userData.客户ID) {
      ElMessage.warning('请先登录')
      router.push('/login')
      return
    }

    const response = await axios.get('http://localhost:3000/api/customer/profile', {
      params: {
        customerId: userData.客户ID
      }
    })
    if (response.data && response.data.data) {
      customerInfo.value = response.data.data
      console.log('获取到的客户信息:', customerInfo.value)
    } else {
      console.error('获取客户信息返回数据格式不正确:', response.data)
      ElMessage.error('获取客户信息失败')
    }
  } catch (error) {
    console.error('获取客户信息失败:', error)
    ElMessage.error('获取客户信息失败')
  } finally {
    loading.value = false
  }
}

// 获取客户订单
const fetchCustomerOrders = async () => {
  ordersLoading.value = true
  try {
    // 从localStorage获取用户信息
    const userData = JSON.parse(localStorage.getItem('user') || 'null')
    if (!userData || !userData.客户ID) {
      return
    }

    const response = await axios.get('http://localhost:3000/api/orders', {
      params: {
        page: currentPage.value,
        limit: pageSize.value,
        customerId: userData.客户ID
      }
    })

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
      
      total.value = response.data.pagination?.total || 0
    } else {
      console.error('获取订单列表返回数据格式不正确:', response.data)
      orders.value = []
      total.value = 0
    }
  } catch (error) {
    console.error('获取订单列表失败:', error)
    ElMessage.error('获取订单列表失败')
    orders.value = []
    total.value = 0
  } finally {
    ordersLoading.value = false
  }
}

// 编辑客户个人信息
const handleEditProfile = () => {
  profileForm.姓名 = customerInfo.value.姓名 || ''
  profileForm.联系电话 = customerInfo.value.联系电话 || ''
  profileForm.地址 = customerInfo.value.地址 || ''
  dialogVisible.value = true
}

// 提交客户个人信息修改
const submitProfileForm = async () => {
  if (!profileFormRef.value) return
  
  await profileFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const response = await axios.put('http://localhost:3000/api/customer/profile', {
          customerId: customerInfo.value.客户ID,
          姓名: profileForm.姓名,
          联系电话: profileForm.联系电话,
          地址: profileForm.地址
        })
        
        // 更新本地客户信息
        if (response.data && response.data.data) {
          customerInfo.value = response.data.data
        } else {
          customerInfo.value.姓名 = profileForm.姓名
          customerInfo.value.联系电话 = profileForm.联系电话
          customerInfo.value.地址 = profileForm.地址
        }
        
        ElMessage.success('个人信息更新成功')
        dialogVisible.value = false
        
        // 刷新订单列表，以便更新订单的配送地址
        fetchCustomerOrders()
      } catch (error) {
        console.error('更新个人信息失败:', error)
        const errorMsg = error.response?.data?.details || error.response?.data?.error || '更新个人信息失败'
        ElMessage.error(errorMsg)
      }
    }
  })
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

// 获取会员等级对应的标签类型
const getMemberLevelType = (level) => {
  const levelMap = {
    '普通': 'info',
    '黄金': 'warning',
    '白金': 'success'
  }
  return levelMap[level] || 'info'
}

// 获取会员等级对应的颜色值
const getMemberLevelColor = (level) => {
  const colorMap = {
    '普通': '#909399',
    '黄金': '#E6A23C',
    '白金': '#67C23A'
  }
  return colorMap[level] || '#909399'
}

// 获取订单状态对应的标签类型
const getOrderStatusType = (status) => {
  const statusMap = {
    '待处理': 'warning',
    '已发货': 'primary',
    '已付款': 'success',
    '已完成': 'info',
    '已取消': 'danger'
  }
  return statusMap[status] || 'info'
}

// 分页相关
const handleSizeChange = (val) => {
  pageSize.value = val
  fetchCustomerOrders()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  fetchCustomerOrders()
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

// 初始化
onMounted(() => {
  fetchCustomerInfo()
  fetchCustomerOrders()
})
</script>

<style scoped>
.customer-profile-container {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.info-card {
  margin-bottom: 20px;
}

.orders-card {
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h3 {
  margin: 0;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style> 