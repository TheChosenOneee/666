<template>
  <el-drawer
    v-model="visible"
    title="购物车"
    :size="isMobile ? '100%' : '450px'"
    direction="rtl"
    :before-close="handleClose"
  >
    <!-- 购物车内容 -->
    <div class="cart-drawer-content">
      <!-- 加载状态 -->
      <div v-if="isLoading" class="loading-container">
        <el-icon class="is-loading" :size="40">
          <Loading />
        </el-icon>
        <p>加载中...</p>
      </div>

      <!-- 购物车商品列表 -->
      <div v-else-if="cartItems.length > 0" class="cart-items-container">
        <div 
          v-for="item in cartItems" 
          :key="item.购物车ID" 
          class="cart-item"
        >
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
          <div class="item-details">
            <div class="item-name">{{ item.商品名称 }}</div>
            <div class="item-price">¥{{ item.售价?.toFixed(2) }}</div>
            
            <!-- 数量控制 -->
            <div class="item-quantity-control">
              <el-input-number
                v-model="item.数量"
                :min="1"
                :max="item.库存量"
                size="small"
                @change="handleQuantityChange(item)"
              />
              <el-button
                type="danger"
                :icon="Delete"
                size="small"
                circle
                @click="handleRemove(item)"
                title="删除"
              />
            </div>

            <!-- 小计 -->
            <div class="item-subtotal">
              小计：<span class="subtotal-price">¥{{ calculateSubtotal(item) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 空购物车状态 -->
      <div v-else class="empty-cart">
        <el-empty description="购物车是空的">
          <el-button type="primary" @click="handleGoShopping">
            去购物
          </el-button>
        </el-empty>
      </div>
    </div>

    <!-- 底部操作栏 -->
    <template #footer>
      <div v-if="cartItems.length > 0" class="cart-footer">
        <div class="total-section">
          <div class="total-label">总计：</div>
          <div class="total-amount">¥{{ cartTotal.toFixed(2) }}</div>
          <div class="total-items">({{ totalItemCount }}件)</div>
        </div>
        <div class="action-buttons">
          <el-button @click="handleClearCart" :icon="Delete" size="large">
            清空
          </el-button>
          <el-button 
            type="primary" 
            @click="handleCheckout" 
            size="large"
            :icon="ShoppingCart"
          >
            去结算
          </el-button>
        </div>
      </div>
    </template>
  </el-drawer>
</template>

<script setup>
/* eslint-disable no-undef */
import { computed, watch } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Picture, Delete, ShoppingCart, Loading } from '@element-plus/icons-vue'

// Props
const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

// Emits
const emit = defineEmits(['update:modelValue'])

const store = useStore()
const router = useRouter()

// 控制抽屉显示/隐藏
const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

// 从store获取购物车数据
const cartItems = computed(() => store.getters['cart/cartItems'])
const cartTotal = computed(() => store.getters['cart/cartTotal'])
const isLoading = computed(() => store.getters['cart/isLoading'])

// 计算总商品数量
const totalItemCount = computed(() => {
  return cartItems.value.reduce((count, item) => count + item.数量, 0)
})

// 检测是否为移动设备
const isMobile = computed(() => {
  return window.innerWidth <= 768
})

// 获取商品图片URL
const getProductImageUrl = (productId) => {
  if (!productId) {
    return 'https://via.placeholder.com/80x80'
  }
  return `http://localhost:3000/images/products/${productId}.png`
}

// 计算商品小计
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
      购物车ID: item.购物车ID,
      数量: item.数量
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
      `确定要删除"${item.商品名称}"吗？`, 
      '删除确认', 
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await store.dispatch('cart/removeCartItem', item.购物车ID)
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
      '确定要清空购物车吗？', 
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

// 去购物
const handleGoShopping = () => {
  visible.value = false
  router.push('/shop')
}

// 去结算
const handleCheckout = () => {
  visible.value = false
  router.push('/cart')
}

// 关闭抽屉
const handleClose = (done) => {
  done()
}

// 监听抽屉打开，自动刷新购物车数据
watch(visible, async (newValue) => {
  if (newValue) {
    try {
      await store.dispatch('cart/fetchCart')
    } catch (error) {
      console.error('获取购物车失败:', error)
    }
  }
})
</script>

<style scoped>
.cart-drawer-content {
  height: 100%;
  display: flex;
  flex-direction: column;
}

/* 加载状态 */
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: #909399;
}

.loading-container p {
  margin-top: 15px;
  font-size: 14px;
}

/* 购物车商品列表容器 */
.cart-items-container {
  flex: 1;
  overflow-y: auto;
  padding: 0 0 20px 0;
}

/* 购物车商品项 */
.cart-item {
  display: flex;
  gap: 12px;
  padding: 16px 0;
  border-bottom: 1px solid #f0f0f0;
}

.cart-item:last-child {
  border-bottom: none;
}

/* 商品图片 */
.item-image {
  flex-shrink: 0;
}

.product-image {
  width: 80px;
  height: 80px;
  border-radius: 6px;
  object-fit: cover;
}

.image-placeholder {
  width: 80px;
  height: 80px;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f5f7fa;
  color: #909399;
  font-size: 24px;
  border-radius: 6px;
}

/* 商品详情 */
.item-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.item-name {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  line-height: 1.4;
}

.item-price {
  color: #f56c6c;
  font-weight: bold;
  font-size: 16px;
}

/* 数量控制 */
.item-quantity-control {
  display: flex;
  align-items: center;
  gap: 10px;
}

.item-quantity-control :deep(.el-input-number) {
  width: 100px;
}

/* 小计 */
.item-subtotal {
  font-size: 13px;
  color: #606266;
}

.subtotal-price {
  color: #303133;
  font-weight: 600;
  font-size: 15px;
}

/* 空购物车 */
.empty-cart {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 40px 20px;
}

/* 底部操作栏 */
.cart-footer {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px 0 0 0;
  border-top: 2px solid #e4e7ed;
}

.total-section {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
}

.total-label {
  font-size: 16px;
  color: #606266;
}

.total-amount {
  font-size: 24px;
  color: #f56c6c;
  font-weight: bold;
}

.total-items {
  font-size: 14px;
  color: #909399;
}

.action-buttons {
  display: flex;
  gap: 10px;
}

.action-buttons .el-button {
  flex: 1;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .product-image,
  .image-placeholder {
    width: 70px;
    height: 70px;
  }

  .item-name {
    font-size: 13px;
  }

  .item-price {
    font-size: 15px;
  }

  .item-quantity-control :deep(.el-input-number) {
    width: 90px;
  }
}

/* 滚动条样式 */
.cart-items-container::-webkit-scrollbar {
  width: 6px;
}

.cart-items-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.cart-items-container::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.cart-items-container::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>
