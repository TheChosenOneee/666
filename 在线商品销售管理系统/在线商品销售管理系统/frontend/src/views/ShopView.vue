<template>
  <div class="shop-container">
    <!-- 搜索筛选区域 -->
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="商品名称">
          <el-input v-model="searchForm.name" placeholder="请输入商品名称"></el-input>
        </el-form-item>
        <el-form-item label="品牌">
          <el-input v-model="searchForm.brand" placeholder="请输入品牌"></el-input>
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="searchForm.category" placeholder="请选择分类">
            <el-option label="全部" value=""></el-option>
            <el-option label="冬季运动" value="冬季运动"></el-option>
            <el-option label="户外装备" value="户外装备"></el-option>
            <el-option label="穿戴设备" value="穿戴设备"></el-option>
            <el-option label="球类" value="球类"></el-option>
            <el-option label="球拍" value="球拍"></el-option>
            <el-option label="运动服" value="运动服"></el-option>
            <el-option label="运动鞋" value="运动鞋"></el-option>
            <el-option label="配件" value="配件"></el-option>
            <el-option label="健身器材" value="健身器材"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 商品列表 -->
    <el-row :gutter="20" class="product-list">
      <el-col :span="6" v-for="product in products" :key="product.商品ID">
        <el-card class="product-card" :body-style="{ padding: '0px' }">
          <div class="product-image" @click="goToProductDetail(product.商品ID)" style="cursor: pointer;">
            <el-image 
              :src="getProductImageUrl(product.商品ID)"
              fit="cover"
              :preview-src-list="[getProductImageUrl(product.商品ID)]"
              @error="handleImageError"
              lazy
              :scroll-container="'.shop-container'"
            >
              <template #placeholder>
                <div class="image-placeholder">
                  <el-icon class="is-loading"><Loading /></el-icon>
                  <span style="font-size: 12px; margin-top: 5px;">加载中...</span>
                </div>
              </template>
              <template #error>
                <div class="image-placeholder">
                  <el-icon><Picture /></el-icon>
                  <span style="font-size: 12px; margin-top: 5px;">图片加载失败</span>
                </div>
              </template>
            </el-image>
          </div>
          <div class="product-info">
            <h3 class="product-name" @click="goToProductDetail(product.商品ID)" style="cursor: pointer;">{{ product.名称 }}</h3>
            <p class="product-brand">品牌：{{ product.品牌 }}</p>
            <p class="product-category">分类：{{ product.分类 }}</p>
            <div class="product-price">
              <span class="price">¥{{ product.售价 }}</span>
              <span class="stock" :class="{ 'low-stock': product.库存量 <= 5 }">库存：{{ product.库存量 }}</span>
            </div>
            <div class="product-actions">
              <el-input-number 
                v-model="product.quantity" 
                :min="1" 
                :max="product.库存量"
                size="small"
                @change="handleQuantityChange(product)"
              ></el-input-number>
              <el-button 
                type="primary" 
                size="small" 
                @click="handleAddToCart(product)"
                :loading="addingToCart[product.商品ID]"
              >
                加入购物车
              </el-button>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 无商品提示 -->
    <el-empty v-if="products.length === 0 && !loading" description="暂无可购买的商品"></el-empty>

    <!-- 分页 -->
    <div class="pagination-container">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[8, 16, 24, 32]"
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 购买确认对话框 -->
    <el-dialog
      v-model="buyDialogVisible"
      title="确认购买"
      width="600px"
    >
      <el-form :model="orderForm" label-width="100px">
        <el-form-item label="商品信息">
          <div class="product-info-box">
            <p><strong>商品名称：</strong>{{ selectedProduct?.名称 }}</p>
            <p><strong>品牌：</strong>{{ selectedProduct?.品牌 }}</p>
            <p><strong>单价：</strong>¥{{ selectedProduct?.售价 }}</p>
            <p><strong>数量：</strong>
              <el-input-number 
                v-model="selectedProduct.quantity" 
                :min="1" 
                :max="selectedProduct?.库存量"
                size="small"
                @change="updateTotalPrice"
              ></el-input-number>
            </p>
            <p><strong>总价：</strong>¥{{ totalPrice }}</p>
          </div>
        </el-form-item>
        
        <el-divider content-position="center">收货信息</el-divider>
        
        <el-form-item label="收货人姓名" required>
          <el-input 
            v-model="orderForm.收货人姓名" 
            placeholder="请输入收货人姓名"
          ></el-input>
        </el-form-item>
        
        <el-form-item label="联系电话" required>
          <el-input 
            v-model="orderForm.联系电话" 
            placeholder="请输入联系电话"
          ></el-input>
        </el-form-item>
        
        <el-form-item label="配送地址" required>
          <el-input 
            type="textarea" 
            v-model="orderForm.配送地址" 
            :rows="2" 
            placeholder="请输入配送地址"
          ></el-input>
        </el-form-item>
        
        <el-divider content-position="center">支付信息</el-divider>
        
        <el-form-item label="支付方式">
          <el-select v-model="orderForm.支付方式" style="width: 100%">
            <el-option label="现金" value="现金"></el-option>
            <el-option label="支付宝" value="支付宝"></el-option>
            <el-option label="微信" value="微信"></el-option>
            <el-option label="银联支付" value="银联支付"></el-option>
          </el-select>
        </el-form-item>
        
        <el-form-item label="备注">
          <el-input 
            type="textarea" 
            v-model="orderForm.备注" 
            :rows="2" 
            placeholder="请输入备注信息"
          ></el-input>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="buyDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmBuy" :loading="buying">
            确认购买
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Picture, Loading } from '@element-plus/icons-vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import { useStore } from 'vuex'

const products = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(8)
const loading = ref(false)
const buying = ref(false)
const buyDialogVisible = ref(false)
const selectedProduct = ref(null)
const router = useRouter()
const store = useStore()
const addingToCart = ref({})

// 订单表单数据
const orderForm = reactive({
  收货人姓名: '',
  联系电话: '',
  配送地址: '',
  支付方式: '现金',
  备注: ''
})

// 计算总价
const totalPrice = computed(() => {
  if (!selectedProduct.value) return '0.00'
  return (selectedProduct.value.售价 * selectedProduct.value.quantity).toFixed(2)
})

// 更新总价（当数量变化时）
const updateTotalPrice = () => {
  // 总价会通过计算属性自动更新
}

// 搜索表单
const searchForm = reactive({
  name: '',
  brand: '',
  category: ''
})

// 注意：后端API已经过滤了在售和有库存的商品，前端不需要再次过滤

// 获取商品列表
const fetchProducts = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      limit: pageSize.value,
      name: searchForm.name,
      brand: searchForm.brand,
      category: searchForm.category,
      status: '在售'  // 只获取在售商品
    }
    
    console.log('搜索参数:', params)
    
    const { data } = await axios.get('http://localhost:3000/api/products', { params })
    
    console.log('API返回数据:', data)
    
    // 为每个商品添加购买数量字段
    products.value = (data.data || []).map(product => ({
      ...product,
      quantity: 1
    }))
    total.value = data.pagination?.total || 0
    
    console.log('商品总数:', products.value.length)
  } catch (error) {
    console.error('获取商品列表失败:', error)
    products.value = []
    total.value = 0
    ElMessage.error('获取商品列表失败')
  }
  loading.value = false
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
  fetchProducts()
}

// 重置搜索
const resetSearch = () => {
  Object.keys(searchForm).forEach(key => {
    searchForm[key] = ''
  })
  handleSearch()
}

// 数量变化
const handleQuantityChange = (product) => {
  if (product.quantity > product.库存量) {
    product.quantity = product.库存量
    ElMessage.warning('超出库存数量')
  }
}

// 加入购物车
const handleAddToCart = async (product) => {
  // 检查用户登录状态
  const userData = JSON.parse(localStorage.getItem('user') || 'null')
  if (!userData) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }
  
  if (userData.身份 === '管理') {
    ElMessage.warning('管理员不能添加商品到购物车')
    return
  }
  
  // 检查商品状态和库存
  if (product.状态 !== '在售') {
    ElMessage.warning('该商品已下架')
    return
  }
  
  if (product.库存量 <= 0) {
    ElMessage.warning('该商品库存不足')
    return
  }
  
  if (product.quantity > product.库存量) {
    ElMessage.warning('超出库存数量')
    return
  }
  
  // 设置加载状态
  addingToCart.value[product.商品ID] = true
  
  try {
    // 调用购物车store的addToCart action
    await store.dispatch('cart/addToCart', {
      商品ID: product.商品ID,
      数量: product.quantity
    })
    
    ElMessage.success(`已将 ${product.名称} 加入购物车`)
    
    // 重置数量为1
    product.quantity = 1
  } catch (error) {
    console.error('添加到购物车失败:', error)
    const errorMsg = error.response?.data?.error || error.response?.data?.details || '添加到购物车失败'
    ElMessage.error(errorMsg)
  } finally {
    // 清除加载状态
    addingToCart.value[product.商品ID] = false
  }
}

// 跳转到商品详情页
const goToProductDetail = (productId) => {
  router.push(`/product/${productId}`)
}

// 购买 (备用函数，当前使用购物车流程)
// eslint-disable-next-line no-unused-vars
const handleBuy = (product) => {
  if (product.状态 !== '在售') {
    ElMessage.warning('该商品已下架')
    return
  }
  if (product.库存量 <= 0) {
    ElMessage.warning('该商品库存不足')
    return
  }
  
  selectedProduct.value = product
  
  // 获取用户信息并初始化订单表单
  try {
    const userData = JSON.parse(localStorage.getItem('user') || 'null');
    console.log('购买时获取到的用户数据:', userData);
    
    if (!userData) {
      ElMessage.warning('请先登录')
      router.push('/login')
      return
    }
    
    if (userData.身份 === '管理') {
      ElMessage.warning('管理员不能购买商品')
      return
    }
    
    if (!userData.客户ID) {
      ElMessage.warning('您的账户未关联客户信息，请联系客服')
      return
    }
    
    // 先从localStorage中获取基本信息
    orderForm.收货人姓名 = userData.姓名 || '';
    orderForm.联系电话 = userData.联系电话 || '';
    orderForm.配送地址 = userData.地址 || '';
    orderForm.支付方式 = '现金';
    orderForm.备注 = '';
    
    // 如果localStorage中的信息不完整，尝试从API获取完整的客户信息
    if (!orderForm.收货人姓名 || !orderForm.联系电话 || !orderForm.配送地址) {
      console.log('从API获取完整客户信息...');
      fetchCustomerInfo(userData.客户ID);
    } else {
      buyDialogVisible.value = true;
    }
    
    // 显示提示信息，告诉用户可以修改收货信息
    ElMessage.info('您可以修改收货信息，这不会影响您的默认信息');
  } catch (error) {
    console.error('获取用户信息失败:', error);
    ElMessage.warning('获取用户信息失败，请重新登录')
    router.push('/login')
  }
}

// 从API获取完整的客户信息
const fetchCustomerInfo = async (customerId) => {
  try {
    const response = await axios.get(`http://localhost:3000/api/customers/${customerId}`);
    if (response.data && response.data.data) {
      const customerData = response.data.data;
      console.log('从API获取到的客户信息:', customerData);
      
      // 更新订单表单
      orderForm.收货人姓名 = customerData.姓名 || orderForm.收货人姓名;
      orderForm.联系电话 = customerData.联系电话 || orderForm.联系电话;
      orderForm.配送地址 = customerData.地址 || orderForm.配送地址;
      
      // 更新localStorage中的用户信息，但仅用于显示，不会在提交订单时更新到数据库
      const userData = JSON.parse(localStorage.getItem('user') || 'null');
      if (userData) {
        // 只更新localStorage中缺失的信息，不覆盖已有信息
        if (!userData.姓名) userData.姓名 = customerData.姓名;
        if (!userData.联系电话) userData.联系电话 = customerData.联系电话;
        if (!userData.地址) userData.地址 = customerData.地址;
        
        localStorage.setItem('user', JSON.stringify(userData));
      }
    }
  } catch (error) {
    console.error('获取客户信息失败:', error);
    ElMessage.warning('获取客户信息失败，将使用默认信息');
  } finally {
    buyDialogVisible.value = true;
  }
}

// 确认购买
const confirmBuy = async () => {
  if (!selectedProduct.value) return
  
  // 表单验证
  if (!orderForm.收货人姓名.trim()) {
    ElMessage.warning('请输入收货人姓名')
    return
  }
  
  if (!orderForm.联系电话.trim()) {
    ElMessage.warning('请输入联系电话')
    return
  }
  
  if (!orderForm.配送地址.trim()) {
    ElMessage.warning('请输入配送地址')
    return
  }
  
  buying.value = true
  try {
    // 获取用户数据
    const userData = JSON.parse(localStorage.getItem('user') || 'null');
    console.log('确认购买时的用户数据:', userData);
    
    if (!userData) {
      ElMessage.warning('请先登录')
      buying.value = false
      router.push('/login')
      return
    }
    
    if (userData.身份 === '管理') {
      ElMessage.warning('管理员不能购买商品')
      buying.value = false
      return
    }
    
    if (!userData.客户ID) {
      ElMessage.warning('您的账户未关联客户信息，请联系客服')
      buying.value = false
      return
    }
    
    // 再次检查库存
    const freshProductData = await axios.get(`http://localhost:3000/api/products/${selectedProduct.value.商品ID}`);
    const currentStock = freshProductData.data.data.库存量;
    
    if (currentStock < selectedProduct.value.quantity) {
      ElMessage.warning(`商品库存不足，当前库存: ${currentStock}`)
      buying.value = false
      return
    }
    
    // 注意：不再更新用户信息到localStorage和数据库
    // 订单信息和用户默认信息保持独立
    
    const orderData = {
      customerId: userData.客户ID,
      orderDetails: [{
        productId: selectedProduct.value.商品ID,
        quantity: selectedProduct.value.quantity,
        price: selectedProduct.value.售价
      }],
      paymentMethod: orderForm.支付方式,
      remarks: orderForm.备注,
      shippingAddress: orderForm.配送地址,
      contactPhone: orderForm.联系电话,
      receiverName: orderForm.收货人姓名
    }
    
    console.log('提交订单数据:', orderData);

    // eslint-disable-next-line no-unused-vars
    const response = await axios.post('http://localhost:3000/api/orders', orderData)
    
    ElMessage.success('购买成功，订单已生成')
    buyDialogVisible.value = false
    // 刷新商品列表，确保库存显示正确
    fetchProducts()
  } catch (error) {
    console.error('购买失败:', error)
    console.error('错误详情:', error.response?.data)
    ElMessage.error(error.response?.data?.error || error.response?.data?.details || '购买失败')
  } finally {
    buying.value = false
  }
}

// 分页处理
const handleSizeChange = (val) => {
  pageSize.value = val
  fetchProducts()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  fetchProducts()
}

// 获取商品图片URL
const getProductImageUrl = (productId) => {
  if (!productId) {
    console.log('商品ID为空，使用默认图片')
    return 'https://via.placeholder.com/200x200'
  }
  
  // 使用商品ID作为图片名称
  const extension = '.png'  // 统一使用小写的.png
  const baseUrl = 'http://localhost:3000/images/products/'
  
  const url = `${baseUrl}${productId}${extension}`
  
  // 只在开发环境下记录日志
  if (process.env.NODE_ENV === 'development') {
    console.log('商品ID:', productId)
    console.log('图片URL:', url)
  }
  
  return url
}

// 添加图片加载错误处理
const handleImageError = (e) => {
  console.log('图片加载失败，使用默认图片')
  // 直接使用默认图片，不再尝试其他扩展名
  e.target.src = 'https://via.placeholder.com/200x200'
}

// 初始化
onMounted(() => {
  // 检查用户身份
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  if (!user) {
    ElMessage.warning('请先登录');
    router.push('/login');
    return;
  }
  
  if (user.身份 === '管理') {
    ElMessage.warning('管理员无法访问商品订购页面');
    router.push('/products');
    return;
  }
  
  // 确认是客户身份后加载商品列表
  fetchProducts();
})
</script>

<style scoped>
.shop-container {
  padding: 20px;
}

.search-card {
  margin-bottom: 20px;
}

.search-form {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.product-list {
  margin-bottom: 20px;
}

.product-card {
  margin-bottom: 20px;
  transition: all 0.3s;
}

.product-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 2px 12px 0 rgba(0,0,0,0.1);
}

.product-image {
  height: 200px;
  overflow: hidden;
}

.product-image .el-image {
  width: 100%;
  height: 100%;
}

.image-placeholder {
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f5f7fa;
  color: #909399;
  font-size: 24px;
}

.product-info {
  padding: 14px;
}

.product-name {
  margin: 0;
  font-size: 16px;
  font-weight: bold;
  color: #303133;
}

.product-brand,
.product-category {
  margin: 5px 0;
  font-size: 14px;
  color: #606266;
}

.product-price {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 10px 0;
}

.price {
  color: #f56c6c;
  font-size: 18px;
  font-weight: bold;
}

.stock {
  color: #909399;
  font-size: 14px;
}

.low-stock {
  color: #e6a23c;
  font-weight: bold;
}

.product-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.product-info-box {
  padding: 10px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background-color: #f9fafc;
}

.product-info-box p {
  margin: 10px 0;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .product-list .el-col {
    width: 33.33% !important;
  }
}

@media (max-width: 768px) {
  .product-list .el-col {
    width: 50% !important;
  }
  
  .search-form {
    flex-direction: column;
  }
  
  .search-form .el-form-item {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .product-list .el-col {
    width: 100% !important;
  }
  
  .product-actions {
    flex-direction: column;
    gap: 10px;
  }
  
  .product-actions button {
    width: 100%;
  }
}
</style> 