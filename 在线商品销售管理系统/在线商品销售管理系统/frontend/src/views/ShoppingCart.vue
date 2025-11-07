<template>
  <div class="shopping-cart-container">
    <el-card class="cart-header">
      <h2>购物车</h2>
    </el-card>

    <!-- 购物车商品列表 -->
    <div v-if="cartItems.length > 0" class="cart-content">
      <!-- 商品列表 -->
      <el-card 
        v-for="item in cartItems" 
        :key="item.购物车ID" 
        class="cart-item-card"
        shadow="hover"
      >
        <div class="cart-item">
          <!-- 商品图片 -->
          <div class="item-image">
            <el-image
              :src="getProductImageUrl(item.商品ID)"
              fit="cover"
              class="product-image"
            >
              <template #error>
                <div class="image-placeholder">
                  <el-icon><Picture /></el-icon>
                </div>
              </template>
            </el-image>
          </div>

          <!-- 商品信息 -->
          <div class="item-info">
            <h3 class="item-name">{{ item.商品名称 }}</h3>
            <div class="item-details">
              <span class="item-price">¥{{ item.售价?.toFixed(2) }}</span>
              <span class="item-stock">库存：{{ item.库存量 }}</span>
            </div>
          </div>

          <!-- 数量控制 -->
          <div class="item-quantity">
            <span class="quantity-label">数量</span>
            <el-input-number
              v-model="item.数量"
              :min="1"
              :max="item.库存量"
              size="default"
              @change="handleQuantityChange(item)"
            />
          </div>

          <!-- 小计 -->
          <div class="item-subtotal">
            <span class="subtotal-label">小计</span>
            <span class="subtotal-price">¥{{ calculateSubtotal(item) }}</span>
          </div>

          <!-- 操作按钮 -->
          <div class="item-actions">
            <el-button
              type="danger"
              :icon="Delete"
              circle
              @click="handleRemove(item)"
              title="删除"
            />
          </div>
        </div>
      </el-card>

      <!-- 购物车底部 -->
      <el-card class="cart-footer-card">
        <div class="cart-footer">
          <div class="cart-actions">
            <el-button @click="handleClearCart" :icon="Delete">清空购物车</el-button>
            <el-button type="primary" @click="handleContinueShopping" :icon="ShoppingCart">继续购物</el-button>
          </div>
          <div class="cart-summary">
            <div class="total-info">
              <span class="total-label">总计：</span>
              <span class="total-price">¥{{ cartTotal.toFixed(2) }}</span>
              <span class="total-items">(共 {{ totalItemCount }} 件商品)</span>
            </div>
            <el-button type="primary" size="large" @click="handleCheckout">
              结算
            </el-button>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 空购物车状态 -->
    <el-card v-else class="empty-cart">
      <el-empty description="购物车是空的">
        <el-button type="primary" @click="handleContinueShopping">
          去购物
        </el-button>
      </el-empty>
    </el-card>

    <!-- 结算对话框 -->
    <el-dialog
      v-model="checkoutDialogVisible"
      title="确认订单"
      width="600px"
      :close-on-click-modal="false"
    >
      <div class="checkout-content">
        <!-- 订单明细 -->
        <div class="order-summary">
          <h3>订单明细</h3>
          <div class="order-items">
            <div 
              v-for="item in cartItems" 
              :key="item.购物车ID"
              class="order-item"
            >
              <span class="item-name">{{ item.商品名称 }}</span>
              <span class="item-quantity">x{{ item.数量 }}</span>
              <span class="item-price">¥{{ calculateSubtotal(item) }}</span>
            </div>
          </div>
          <div class="order-total">
            <span class="total-label">订单总金额：</span>
            <span class="total-amount">¥{{ cartTotal.toFixed(2) }}</span>
          </div>
        </div>

        <!-- 收货信息表单 -->
        <el-form 
          :model="checkoutForm" 
          label-width="100px"
          class="checkout-form"
        >
          <el-form-item label="收货人" required>
            <el-input 
              v-model="checkoutForm.收货人" 
              placeholder="请输入收货人姓名"
            />
          </el-form-item>

          <el-form-item label="联系电话" required>
            <el-input 
              v-model="checkoutForm.联系电话" 
              placeholder="请输入联系电话"
              maxlength="11"
            />
          </el-form-item>

          <el-form-item label="配送地址" required>
            <el-input 
              v-model="checkoutForm.配送地址" 
              type="textarea"
              :rows="3"
              placeholder="请输入详细的配送地址"
            />
          </el-form-item>

          <el-form-item label="支付方式" required>
            <el-select 
              v-model="checkoutForm.支付方式" 
              placeholder="请选择支付方式"
              style="width: 100%"
            >
              <el-option
                v-for="method in paymentMethods"
                :key="method.value"
                :label="method.label"
                :value="method.value"
              />
            </el-select>
          </el-form-item>

          <el-form-item label="订单备注">
            <el-input 
              v-model="checkoutForm.备注" 
              type="textarea"
              :rows="2"
              placeholder="选填，如有特殊要求请在此说明"
            />
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="checkoutDialogVisible = false">取消</el-button>
          <el-button 
            type="primary" 
            :loading="checkoutLoading"
            @click="submitOrder"
          >
            提交订单
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, reactive } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Picture, Delete, ShoppingCart } from '@element-plus/icons-vue'

const store = useStore()
const router = useRouter()

// 获取用户信息
const userInfo = computed(() => {
  const userStr = localStorage.getItem('user')
  if (!userStr) return null
  return JSON.parse(userStr)
})

// 从store获取购物车数据
const cartItems = computed(() => store.getters['cart/cartItems'])
const cartTotal = computed(() => store.getters['cart/cartTotal'])

// 计算总商品数量
const totalItemCount = computed(() => {
  return cartItems.value.reduce((count, item) => count + item.数量, 0)
})

// 获取商品图片URL
const getProductImageUrl = (productId) => {
  if (!productId) {
    return 'https://via.placeholder.com/120x120'
  }
  return `http://localhost:3000/images/products/${productId}.png`
}

// 计算商品小计（实时计算）
const calculateSubtotal = (item) => {
  const subtotal = (item.售价 || 0) * (item.数量 || 0)
  return subtotal.toFixed(2)
}

// 数量变化处理
const handleQuantityChange = async (item) => {
  try {
    // 验证库存
    if (item.数量 > item.库存量) {
      ElMessage.warning(`库存不足，最多只能购买 ${item.库存量} 件`)
      item.数量 = item.库存量
      return
    }

    await store.dispatch('cart/updateCartItem', {
      customerId: userInfo.value.客户ID,
      productId: item.商品ID,
      quantity: item.数量
    })
    ElMessage.success('数量已更新')
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '更新失败')
    // 失败时重新获取购物车数据
    await store.dispatch('cart/fetchCart')
  }
}

// 删除商品
const handleRemove = async (item) => {
  try {
    await ElMessageBox.confirm(
      `确定要从购物车中删除"${item.商品名称}"吗？`, 
      '删除确认', 
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await store.dispatch('cart/removeCartItem', {
      customerId: userInfo.value.客户ID,
      productId: item.商品ID
    })
    ElMessage.success('商品已删除')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

// 清空购物车
const handleClearCart = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要清空购物车吗？此操作不可恢复。', 
      '清空确认', 
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await store.dispatch('cart/clearCart')
    ElMessage.success('购物车已清空')
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('清空失败')
    }
  }
}

// 继续购物
const handleContinueShopping = () => {
  router.push('/shop')
}

// 结算对话框状态
const checkoutDialogVisible = ref(false)
const checkoutForm = reactive({
  收货人: '',
  联系电话: '',
  配送地址: '',
  支付方式: '支付宝',
  备注: ''
})
const checkoutLoading = ref(false)

// 支付方式选项
const paymentMethods = [
  { label: '支付宝', value: '支付宝' },
  { label: '微信支付', value: '微信支付' },
  { label: '银行卡', value: '银行卡' },
  { label: '现金', value: '现金' }
]

// 结算
const handleCheckout = () => {
  if (cartItems.value.length === 0) {
    ElMessage.warning('购物车为空，无法结算')
    return
  }

  // 从localStorage获取用户信息
  const userStr = localStorage.getItem('user')
  if (!userStr) {
    ElMessage.error('请先登录')
    router.push('/login')
    return
  }

  const user = JSON.parse(userStr)
  
  // 预填充客户信息
  checkoutForm.收货人 = user.姓名 || ''
  checkoutForm.联系电话 = user.联系电话 || ''
  checkoutForm.配送地址 = user.地址 || ''
  checkoutForm.支付方式 = '支付宝'
  checkoutForm.备注 = ''

  checkoutDialogVisible.value = true
}

// 提交订单
const submitOrder = async () => {
  // 验证必填字段
  if (!checkoutForm.收货人) {
    ElMessage.warning('请输入收货人姓名')
    return
  }
  if (!checkoutForm.联系电话) {
    ElMessage.warning('请输入联系电话')
    return
  }
  if (!checkoutForm.配送地址) {
    ElMessage.warning('请输入配送地址')
    return
  }

  // 验证手机号格式
  const phoneRegex = /^1[3-9]\d{9}$/
  if (!phoneRegex.test(checkoutForm.联系电话)) {
    ElMessage.warning('请输入正确的手机号码')
    return
  }

  try {
    checkoutLoading.value = true

    // 从localStorage获取用户信息
    const userStr = localStorage.getItem('user')
    const user = JSON.parse(userStr)

    // 调用结算API
    const response = await store.dispatch('cart/checkout', {
      customerId: user.客户ID,
      paymentMethod: checkoutForm.支付方式,
      remarks: checkoutForm.备注,
      shippingAddress: checkoutForm.配送地址,
      contactPhone: checkoutForm.联系电话,
      receiverName: checkoutForm.收货人
    })

    ElMessage.success('订单创建成功！')
    checkoutDialogVisible.value = false

    // 显示订单成功信息
    ElMessageBox.alert(
      `订单号：${response.data.订单ID}<br/>
       订单金额：¥${response.data.订单金额.toFixed(2)}<br/>
       收货人：${response.data.收货人}<br/>
       联系电话：${response.data.联系电话}<br/>
       配送地址：${response.data.配送地址}`,
      '订单创建成功',
      {
        confirmButtonText: '查看订单',
        dangerouslyUseHTMLString: true,
        callback: () => {
          // 跳转到订单页面
          router.push('/customer/orders')
        }
      }
    )

    // 重新获取购物车数据（应该已经清空）
    await store.dispatch('cart/fetchCart')
  } catch (error) {
    console.error('订单创建失败:', error)
    ElMessage.error(error.response?.data?.details || error.response?.data?.error || '订单创建失败')
  } finally {
    checkoutLoading.value = false
  }
}

// 初始化
onMounted(async () => {
  try {
    await store.dispatch('cart/fetchCart')
  } catch (error) {
    ElMessage.error('获取购物车失败')
  }
})
</script>

<style scoped>
.shopping-cart-container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.cart-header {
  margin-bottom: 20px;
}

.cart-header h2 {
  margin: 0;
  font-size: 24px;
  color: #303133;
}

.cart-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 购物车商品卡片 */
.cart-item-card {
  transition: all 0.3s ease;
}

.cart-item-card:hover {
  transform: translateY(-2px);
}

.cart-item {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 10px;
}

/* 商品图片 */
.item-image {
  flex-shrink: 0;
}

.product-image {
  width: 120px;
  height: 120px;
  border-radius: 8px;
  object-fit: cover;
}

.image-placeholder {
  width: 120px;
  height: 120px;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f5f7fa;
  color: #909399;
  font-size: 32px;
  border-radius: 8px;
}

/* 商品信息 */
.item-info {
  flex: 1;
  min-width: 0;
}

.item-name {
  margin: 0 0 10px 0;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-details {
  display: flex;
  gap: 20px;
  align-items: center;
}

.item-price {
  color: #f56c6c;
  font-weight: bold;
  font-size: 20px;
}

.item-stock {
  color: #909399;
  font-size: 14px;
}

/* 数量控制 */
.item-quantity {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.quantity-label {
  font-size: 14px;
  color: #606266;
}

/* 小计 */
.item-subtotal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-width: 120px;
}

.subtotal-label {
  font-size: 14px;
  color: #606266;
}

.subtotal-price {
  color: #303133;
  font-weight: bold;
  font-size: 22px;
}

/* 操作按钮 */
.item-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* 购物车底部 */
.cart-footer-card {
  margin-top: 20px;
  background-color: #f5f7fa;
}

.cart-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
}

.cart-actions {
  display: flex;
  gap: 10px;
}

.cart-summary {
  display: flex;
  align-items: center;
  gap: 30px;
}

.total-info {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.total-label {
  font-size: 18px;
  color: #606266;
}

.total-price {
  font-size: 32px;
  color: #f56c6c;
  font-weight: bold;
}

.total-items {
  font-size: 14px;
  color: #909399;
}

/* 空购物车 */
.empty-cart {
  padding: 60px 0;
}

/* 结算对话框样式 */
.checkout-content {
  padding: 10px 0;
}

.order-summary {
  margin-bottom: 30px;
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 8px;
}

.order-summary h3 {
  margin: 0 0 15px 0;
  font-size: 16px;
  color: #303133;
  font-weight: 600;
}

.order-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 15px;
}

.order-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  background-color: white;
  border-radius: 6px;
}

.order-item .item-name {
  flex: 1;
  font-size: 14px;
  color: #606266;
}

.order-item .item-quantity {
  margin: 0 15px;
  font-size: 14px;
  color: #909399;
}

.order-item .item-price {
  font-size: 15px;
  color: #f56c6c;
  font-weight: 600;
}

.order-total {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding-top: 15px;
  border-top: 2px solid #e4e7ed;
}

.order-total .total-label {
  font-size: 16px;
  color: #606266;
  margin-right: 10px;
}

.order-total .total-amount {
  font-size: 24px;
  color: #f56c6c;
  font-weight: bold;
}

.checkout-form {
  margin-top: 20px;
}

.checkout-form :deep(.el-form-item__label) {
  font-weight: 500;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .cart-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }

  .item-image {
    align-self: center;
  }

  .item-info {
    width: 100%;
  }

  .item-quantity,
  .item-subtotal {
    flex-direction: row;
    justify-content: space-between;
    width: 100%;
  }

  .item-actions {
    width: 100%;
  }

  .item-actions button {
    width: 100%;
  }

  .cart-footer {
    flex-direction: column;
    gap: 20px;
  }

  .cart-actions {
    width: 100%;
    flex-direction: column;
  }

  .cart-summary {
    width: 100%;
    flex-direction: column;
    gap: 15px;
  }

  .total-info {
    width: 100%;
    justify-content: center;
  }

  .cart-summary button {
    width: 100%;
  }

  /* 结算对话框响应式 */
  .order-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .order-item .item-quantity {
    margin: 0;
  }

  .order-total {
    flex-direction: column;
    align-items: flex-end;
    gap: 5px;
  }
}
</style>
