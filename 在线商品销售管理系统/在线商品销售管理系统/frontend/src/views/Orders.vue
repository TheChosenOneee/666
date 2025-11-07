<template>
  <div class="orders-container">
    <div class="page-header">
      <h2>订单管理</h2>
    </div>

    <!-- 搜索栏 -->
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="订单号">
          <el-input v-model="searchForm.orderId" placeholder="请输入订单号"></el-input>
        </el-form-item>
        <el-form-item label="订单状态">
          <el-select v-model="searchForm.status" placeholder="请选择订单状态">
            <el-option label="全部" value=""></el-option>
            <el-option label="已付款" value="已付款"></el-option>
            <el-option label="已发货" value="已发货"></el-option>
            <el-option label="已完成" value="已完成"></el-option>
            <el-option label="已取消" value="已取消"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 订单列表 -->
    <el-card class="table-card">
      <el-table :data="orders" style="width: 100%" v-loading="loading">
        <el-table-column prop="订单ID" label="订单号" width="100"></el-table-column>
        <el-table-column prop="customerName" label="客户名称"></el-table-column>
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
        <el-table-column label="操作" width="200">
          <template #default="scope">
            <el-button size="small" @click="handleView(scope.row)">查看</el-button>
            <el-button 
              size="small" 
              type="primary" 
              @click="handleEdit(scope.row)"
              :disabled="scope.row.订单状态 === '已取消'"
            >
              编辑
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

    <!-- 新增订单对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="70%"
    >
      <el-form :model="orderForm" label-width="100px">
        <el-form-item label="客户">
          <el-select
            v-model="orderForm.客户ID"
            placeholder="请选择客户"
            style="width: 100%"
            @change="handleCustomerChange"
            :disabled="dialogTitle === '编辑订单'"
          >
            <el-option
              v-for="customer in customers"
              :key="customer.客户ID"
              :label="`${customer.姓名} (ID: ${customer.客户ID})`"
              :value="customer.客户ID"
            >
              <span>{{ customer.姓名 }}</span>
              <span style="float: right; color: #8492a6; font-size: 13px">
                ID: {{ customer.客户ID }}
              </span>
            </el-option>
          </el-select>
        </el-form-item>

        <el-form-item label="配送地址">
          <el-input v-model="orderForm.配送地址" type="textarea" :rows="2" placeholder="配送地址将根据客户信息自动填充"></el-input>
        </el-form-item>

        <!-- 商品明细 -->
        <el-form-item label="商品明细">
          <div class="order-items">
            <el-table :data="orderForm.订单明细" border style="width: 100%">
              <el-table-column label="商品" width="300">
                <template #default="scope">
                  <el-select
                    v-model="scope.row.商品ID"
                    placeholder="请选择商品"
                    style="width: 100%"
                    @change="handleProductChange($event, scope.$index)"
                    :disabled="dialogTitle === '编辑订单'"
                  >
                    <el-option
                      v-for="product in products"
                      :key="product.商品ID"
                      :label="product.名称"
                      :value="product.商品ID"
                    >
                      <span>{{ product.名称 }}</span>
                      <span style="float: right; color: #8492a6; font-size: 13px">
                        #{{ product.商品ID }}
                      </span>
                    </el-option>
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column label="数量" width="180">
                <template #default="scope">
                  <el-input-number
                    v-model="scope.row.数量"
                    :min="1"
                    :max="scope.row.库存量 || 999999"
                    :disabled="!scope.row.商品ID || dialogTitle === '编辑订单'"
                    @change="calculateSubtotal(scope.$index)"
                    style="width: 100%"
                  />
                </template>
              </el-table-column>
              <el-table-column label="单价" width="150">
                <template #default="scope">
                  {{ scope.row.成交价 ? `¥${parseFloat(scope.row.成交价).toFixed(2)}` : '-' }}
                </template>
              </el-table-column>
              <el-table-column label="小计" width="150">
                <template #default="scope">
                  ¥{{ scope.row.小计 || 0 }}
                </template>
              </el-table-column>
              <el-table-column label="操作" width="100" v-if="dialogTitle !== '编辑订单'">
                <template #default="scope">
                  <el-button
                    type="danger"
                    size="small"
                    @click="removeOrderItem(scope.$index)"
                  >
                    删除
                  </el-button>
                </template>
              </el-table-column>
            </el-table>
            <div style="margin-top: 10px" v-if="dialogTitle !== '编辑订单'">
              <el-button type="primary" @click="addOrderItem">添加商品</el-button>
            </div>
          </div>
        </el-form-item>

        <el-form-item label="支付方式">
          <el-select v-model="orderForm.支付方式" :disabled="dialogTitle === '编辑订单'">
            <el-option label="现金" value="现金"></el-option>
            <el-option label="支付宝" value="支付宝"></el-option>
            <el-option label="微信" value="微信"></el-option>
            <el-option label="银联支付" value="银联支付"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="订单状态" v-if="dialogTitle === '编辑订单'">
          <el-select v-model="orderForm.订单状态">
            <el-option label="已付款" value="已付款"></el-option>
            <el-option label="已发货" value="已发货"></el-option>
            <el-option label="已完成" value="已完成"></el-option>
            <el-option label="已取消" value="已取消"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input type="textarea" v-model="orderForm.备注"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitOrder">确定</el-button>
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
        <el-descriptions-item label="客户ID">{{ viewOrder.客户ID }}</el-descriptions-item>
        <el-descriptions-item label="客户姓名">{{ viewOrder.Customer?.姓名 }}</el-descriptions-item>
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
        <el-descriptions-item label="联系电话">{{ viewOrder.Customer?.联系电话 }}</el-descriptions-item>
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
                :src="`http://localhost:3000${scope.row.Product.图片路径}`"
                :preview-src-list="[`http://localhost:3000${scope.row.Product.图片路径}`]"
                fit="cover"
                style="width: 60px; height: 60px; border-radius: 4px;"
                :preview-teleported="true"
              >
                <template #error>
                  <div class="image-slot">
                    <el-icon><Picture /></el-icon>
                  </div>
                </template>
              </el-image>
              <div v-else class="image-slot">
                <el-icon><Picture /></el-icon>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="商品ID" label="商品ID" width="80"></el-table-column>
          <el-table-column label="商品信息" min-width="200">
            <template #default="scope">
              <div>
                <div style="font-weight: bold;">{{ scope.row.商品名称 || scope.row.Product?.名称 }}</div>
                <div style="color: #666; font-size: 12px;">品牌: {{ scope.row.Product?.品牌 || '未知' }}</div>
                <div style="color: #666; font-size: 12px;">条形码: {{ scope.row.条形码 || scope.row.Product?.条形码 || '无' }}</div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="数量" label="数量" width="80" align="center"></el-table-column>
          <el-table-column prop="成交价" label="单价" width="100" align="right">
            <template #default="scope">
              ¥{{ parseFloat(scope.row.成交价 || 0).toFixed(2) }}
            </template>
          </el-table-column>
          <el-table-column label="小计" width="100" align="right">
            <template #default="scope">
              ¥{{ parseFloat(scope.row.小计 || (scope.row.数量 * scope.row.成交价) || 0).toFixed(2) }}
            </template>
          </el-table-column>
        </el-table>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="viewDialogVisible = false">关闭</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: 'OrderManagement'
}
</script>

<script setup>
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage } from 'element-plus'
import { Picture } from '@element-plus/icons-vue'
import axios from 'axios'

// 数据列表
const orders = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(5)
const total = ref(0)

// 搜索表单
const searchForm = reactive({
  orderId: '',
  status: ''
})

// 对话框相关
const dialogVisible = ref(false)
const dialogTitle = ref('编辑订单')
const orderForm = ref({
  客户ID: '',
  支付方式: '现金',
  备注: '',
  配送地址: '',
  订单明细: []
})

// 客户列表
const customers = ref([])

// 商品列表
const products = ref([])

// 获取客户列表
const fetchCustomers = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/customers', {
      params: {
        limit: 1000 // 获取所有客户
      }
    })
    customers.value = response.data.data.map(customer => ({
      ...customer,
      label: `${customer.姓名} (ID: ${customer.客户ID})`
    }))
  } catch (error) {
    ElMessage.error('获取客户列表失败')
  }
}

// 获取商品列表
const fetchProducts = async () => {
  try {
    const response = await axios.get('http://localhost:3000/api/products', {
      params: {
        limit: 1000, // 获取所有商品
        status: '在售' // 只获取在售商品
      }
    })
    products.value = response.data.data
  } catch (error) {
    ElMessage.error('获取商品列表失败')
  }
}

// 处理商品选择变化
const handleProductChange = (productId, index) => {
  const product = products.value.find(p => p.商品ID === productId)
  if (product) {
    // 使用商品表中的售价字段
    const price = parseFloat(product.售价) || 0
    orderForm.value.订单明细[index].成交价 = price
    orderForm.value.订单明细[index].库存量 = product.库存量
    calculateSubtotal(index)
  } else {
    // 如果未选择商品，清空相关字段
    orderForm.value.订单明细[index].成交价 = 0
    orderForm.value.订单明细[index].库存量 = 0
    orderForm.value.订单明细[index].数量 = 0
    orderForm.value.订单明细[index].小计 = 0
  }
}

// 计算小计（仅用于前端显示）
const calculateSubtotal = (index) => {
  const item = orderForm.value.订单明细[index]
  item.小计 = item.数量 * item.成交价
}

// 添加商品明细
const addOrderItem = () => {
  orderForm.value.订单明细.push({
    商品ID: '',
    数量: 1, // 设置默认数量为1
    成交价: 0,
    小计: 0,
    库存量: 0
  })
}

// 删除商品明细
const removeOrderItem = (index) => {
  orderForm.value.订单明细.splice(index, 1)
}

// 处理客户选择变化
const handleCustomerChange = async (customerId) => {
  if (!customerId) return
  try {
    const response = await axios.get(`http://localhost:3000/api/customers/${customerId}`)
    const customer = response.data.data
    orderForm.value.配送地址 = customer.地址 || ''
  } catch (error) {
    console.error('获取客户信息失败:', error)
    ElMessage.error('获取客户信息失败')
  }
}

// 提交订单
const submitOrder = async () => {
  try {
    if (dialogTitle.value === '编辑订单') {
      const orderData = {
        salesOrder: {  // 明确指定更新SalesOrder表
          配送地址: orderForm.value.配送地址,
          备注: orderForm.value.备注,
          订单状态: orderForm.value.订单状态
        }
      }
      console.log('发送编辑请求:', {
        url: `/api/orders/${orderForm.value.订单ID}`,
        data: orderData
      })
      
      const response = await axios.put(`http://localhost:3000/api/orders/${orderForm.value.订单ID}`, orderData)
      console.log('编辑响应:', response.data)
      
      ElMessage.success('订单更新成功')
      
      if (viewDialogVisible.value && viewOrder.订单ID === orderForm.value.订单ID) {
        const detailResponse = await axios.get(`http://localhost:3000/api/orders/${orderForm.value.订单ID}`)
        console.log('更新后的订单数据:', detailResponse.data)
        Object.assign(viewOrder, detailResponse.data.data)
      }
    }
    
    dialogVisible.value = false
    await fetchOrders()
  } catch (error) {
    console.error('编辑订单失败:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    })
    const errorMessage = error.response?.data?.error || '更新订单失败'
    ElMessage.error(errorMessage)
  }
}

// 获取订单列表
const fetchOrders = async () => {
  loading.value = true
  try {
    // 调试信息：打印前端分页参数
    console.log('=== 前端分页参数 ===');
    console.log('当前页 (currentPage):', currentPage.value);
    console.log('每页数量 (pageSize):', pageSize.value);
    console.log('搜索条件:', searchForm);
    
    const requestParams = {
      page: currentPage.value,
      limit: pageSize.value,
      ...searchForm
    };
    
    console.log('发送给后端的完整参数:', requestParams);
    
    const response = await axios.get('http://localhost:3000/api/orders', {
      params: requestParams
    })
    
    console.log('=== 后端响应数据 ===');
    console.log('响应状态:', response.status);
    console.log('响应数据:', response.data);
    console.log('订单数组长度:', response.data.data?.length);
    console.log('分页信息:', response.data.pagination);
    
    // 使用后端返回的订单金额，如果没有则通过明细计算
    orders.value = response.data.data.map(order => {
      // 优先使用后端返回的订单金额
      let orderAmount = parseFloat(order.订单金额 || 0);
      
      // 如果订单金额为0，则尝试从明细计算
      if (orderAmount === 0 && order.OrderDetails && order.OrderDetails.length > 0) {
        orderAmount = order.OrderDetails.reduce((sum, item) => {
          // 如果明细有小计字段，直接使用；否则计算数量×成交价
          const itemTotal = item.小计 ? parseFloat(item.小计) : (item.数量 * item.成交价);
          return sum + itemTotal;
        }, 0);
      }
      
      return {
        ...order,
        订单金额: orderAmount.toFixed(2),
        订单总金额: orderAmount.toFixed(2),
        customerName: order.Customer?.姓名 || order.customerName || '未知客户'
      }
    })
    
    // 修复分页数据获取
    total.value = response.data.pagination?.total || response.data.total || 0
    
    console.log('=== 处理后的数据统计 ===');
    console.log('订单数组长度:', orders.value.length);
    console.log('总记录数 (total):', total.value);
    console.log('当前页 (currentPage):', currentPage.value);
    console.log('每页数量 (pageSize):', pageSize.value);
    console.log('计算的总页数:', Math.ceil(total.value / pageSize.value));
    
    // 验证分页数据的一致性
    if (orders.value.length > pageSize.value) {
      console.warn('⚠️ 警告: 返回的订单数量超过了每页限制!');
      console.warn('返回数量:', orders.value.length, '每页限制:', pageSize.value);
    }
    
    if (orders.value.length === 0 && total.value > 0 && currentPage.value === 1) {
      console.warn('⚠️ 警告: 总数大于0但第一页没有数据!');
    }
    
  } catch (error) {
    console.error('获取订单列表失败:', error)
    ElMessage.error('获取订单列表失败: ' + (error.response?.data?.message || error.message))
  }
  loading.value = false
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

// 搜索
const handleSearch = () => {
  currentPage.value = 1
  fetchOrders()
}

// 重置搜索
const resetSearch = () => {
  Object.keys(searchForm).forEach(key => {
    searchForm[key] = ''
  })
  handleSearch()
}

// 查看对话框相关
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
  Customer: null,
  OrderDetails: []
})

// 查看订单
const handleView = async (row) => {
  try {
    console.log('查看订单详情，订单ID:', row.订单ID)
    // 获取订单详情
    const response = await axios.get(`http://localhost:3000/api/orders/${row.订单ID}`)
    console.log('订单详情响应:', response.data)
    
    if (response.data && response.data.data) {
      const orderData = response.data.data
      
      // 更新查看订单数据
      Object.assign(viewOrder, {
        订单ID: orderData.订单ID || '',
        客户ID: orderData.客户ID || '',
        订单状态: orderData.订单状态 || '',
        下单时间: orderData.下单时间 || '',
        订单总金额: 0,
        支付方式: orderData.支付方式 || '',
        配送地址: orderData.配送地址 || '',
        备注: orderData.备注 || '',
        Customer: orderData.Customer || null,
        OrderDetails: orderData.OrderDetails || []
      })
      
      // 计算订单总金额：遍历订单明细，累加小计
      const totalAmount = orderData.OrderDetails?.reduce((sum, item) => 
        sum + parseFloat(item.小计 || 0), 0).toFixed(2) || '0.00'
      
      viewOrder.订单总金额 = totalAmount
      
      // 更新到订单列表中
      const orderIndex = orders.value.findIndex(o => o.订单ID === row.订单ID)
      if (orderIndex !== -1) {
        orders.value[orderIndex].订单金额 = totalAmount
        orders.value[orderIndex].订单总金额 = totalAmount
      }
      
      console.log('设置的订单数据:', viewOrder)
      viewDialogVisible.value = true
    } else {
      ElMessage.error('订单数据格式不正确')
    }
  } catch (error) {
    console.error('获取订单详情失败:', error)
    ElMessage.error('获取订单详情失败: ' + (error.response?.data?.message || error.message))
  }
}

// 编辑订单
const handleEdit = async (row) => {
  dialogTitle.value = '编辑订单'
  try {
    // 获取订单详情
    const response = await axios.get(`http://localhost:3000/api/orders/${row.订单ID}`)
    const orderData = response.data.data
    
    // 获取客户列表
    await fetchCustomers()
    
    // 更新表单数据
    orderForm.value = {
      订单ID: orderData.订单ID, // 添加订单ID
      客户ID: orderData.客户ID,
      支付方式: orderData.支付方式 || '现金',
      备注: orderData.备注 || '',
      配送地址: orderData.配送地址 || '',
      订单状态: orderData.订单状态 || '待处理', // 添加订单状态
      订单明细: orderData.OrderDetails?.map(detail => ({
        商品ID: detail.商品ID,
        数量: detail.数量,
        成交价: detail.成交价,
        小计: detail.小计,
        库存量: detail.Product?.库存量 || 0
      })) || []
    }

    // 获取商品列表
    await fetchProducts()
    
    dialogVisible.value = true
  } catch (error) {
    console.error('获取订单详情失败:', error)
    ElMessage.error('获取订单详情失败')
  }
}

// 分页相关
const handleSizeChange = (val) => {
  console.log('=== 改变页面大小 ===');
  console.log('新的页面大小:', val);
  console.log('改变前 - 当前页:', currentPage.value, '页面大小:', pageSize.value);
  
  pageSize.value = val
  currentPage.value = 1  // 重置到第一页
  
  console.log('改变后 - 当前页:', currentPage.value, '页面大小:', pageSize.value);
  fetchOrders()
}

const handleCurrentChange = (val) => {
  console.log('=== 改变当前页 ===');
  console.log('新的当前页:', val);
  console.log('改变前当前页:', currentPage.value);
  
  currentPage.value = val
  
  console.log('改变后当前页:', currentPage.value);
  fetchOrders()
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

// 添加错误处理器
const handleResizeObserverError = (e) => {
  if (e.message && e.message.includes('ResizeObserver loop completed with undelivered notifications')) {
    e.stopPropagation()
    e.preventDefault()
    return false
  }
}

const handleGlobalError = (event) => {
  if (event.error && event.error.message && event.error.message.includes('ResizeObserver')) {
    event.preventDefault()
    return false
  }
}

onMounted(() => {
  window.addEventListener('error', handleResizeObserverError)
  window.addEventListener('error', handleGlobalError)
  fetchOrders()
})

onBeforeUnmount(() => {
  window.removeEventListener('error', handleResizeObserverError)
  window.removeEventListener('error', handleGlobalError)
})
</script>

<style scoped>
.orders-container {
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

.image-slot {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 60px;
  height: 60px;
  background: #f5f7fa;
  color: #909399;
  font-size: 20px;
  border-radius: 4px;
}
</style> 