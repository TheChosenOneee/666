<template>
  <div class="product-detail-container">
    <el-card v-loading="loading">
      <!-- 返回按钮 -->
      <div class="back-button">
        <el-button @click="goBack" :icon="ArrowLeft">返回</el-button>
      </div>

      <!-- 商品信息区域 -->
      <div class="product-info-section">
        <!-- 商品图片 -->
        <div class="product-image-container">
          <el-image
            :src="getProductImageUrl(product.商品ID)"
            fit="cover"
            class="product-image"
          >
            <template #error>
              <div class="image-placeholder">
                <el-icon><Picture /></el-icon>
                <p>暂无图片</p>
              </div>
            </template>
          </el-image>
        </div>

        <!-- 商品详情 -->
        <div class="product-details">
          <h1 class="product-name">{{ product.名称 }}</h1>
          
          <!-- 评分信息 -->
          <div class="rating-section">
            <el-rate
              v-model="averageRating"
              disabled
              show-score
              text-color="#ff9900"
              score-template="{value} 分"
            />
            <span class="review-count">({{ reviewCount }} 条评价)</span>
          </div>

          <!-- 价格信息 -->
          <div class="price-section">
            <span class="price-label">价格：</span>
            <span class="price">¥{{ parseFloat(product.售价).toFixed(2) }}</span>
          </div>

          <!-- 商品信息 -->
          <el-descriptions :column="1" border class="product-specs">
            <el-descriptions-item label="品牌">{{ product.品牌 }}</el-descriptions-item>
            <el-descriptions-item label="规格">{{ product.规格 }}</el-descriptions-item>
            <el-descriptions-item label="库存">
              <span :class="{ 'low-stock': product.库存量 < 10 }">
                {{ product.库存量 }} 件
                <el-tag v-if="product.库存量 < 10" type="warning" size="small">库存紧张</el-tag>
              </span>
            </el-descriptions-item>
            <el-descriptions-item label="状态">
              <el-tag :type="product.状态 === '在售' ? 'success' : 'info'">
                {{ product.状态 }}
              </el-tag>
            </el-descriptions-item>
          </el-descriptions>

          <!-- 操作按钮 -->
          <div class="action-buttons">
            <el-input-number
              v-model="quantity"
              :min="1"
              :max="product.库存量"
              :disabled="product.状态 !== '在售' || product.库存量 === 0"
            />
            <el-button
              type="primary"
              size="large"
              :icon="ShoppingCart"
              @click="handleAddToCart"
              :disabled="product.状态 !== '在售' || product.库存量 === 0"
            >
              加入购物车
            </el-button>
          </div>
        </div>
      </div>

      <!-- 商品描述 -->
      <el-divider />
      <div class="product-description">
        <h3>商品描述</h3>
        <p>{{ product.描述 || '暂无描述' }}</p>
      </div>

      <!-- 商品评价区域 -->
      <el-divider />
      
      <!-- 评价提交区域 -->
      <div v-if="canSubmitReview" class="submit-review-section">
        <h3>发表评价</h3>
        <el-form :model="reviewForm" label-width="80px">
          <el-form-item label="评分" required>
            <el-rate v-model="reviewForm.评分" :max="5" show-text />
          </el-form-item>
          <el-form-item label="评价内容">
            <el-input
              v-model="reviewForm.评价内容"
              type="textarea"
              :rows="4"
              placeholder="请输入您的评价（选填）"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="submitReview" :loading="submittingReview">
              提交评价
            </el-button>
          </el-form-item>
        </el-form>
      </div>
      <el-alert
        v-else-if="!isLoggedIn"
        title="请登录后评价"
        type="info"
        :closable="false"
        style="margin-bottom: 20px;"
      />
      <el-alert
        v-else-if="!hasPurchased"
        title="购买后才能评价"
        type="info"
        :closable="false"
        style="margin-bottom: 20px;"
      />
      <el-alert
        v-else-if="hasReviewed"
        title="您已评价过该商品"
        type="success"
        :closable="false"
        style="margin-bottom: 20px;"
      />
      
      <div class="reviews-section">
        <h3>商品评价 ({{ reviewCount }})</h3>
        
        <div v-if="reviews.length > 0" class="reviews-list">
          <div v-for="review in reviews" :key="review.评价ID" class="review-item">
            <div class="review-header">
              <div class="reviewer-info">
                <el-avatar :size="40">{{ review.Customer?.姓名?.charAt(0) || '用' }}</el-avatar>
                <div class="reviewer-details">
                  <span class="reviewer-name">{{ review.Customer?.姓名 || '匿名用户' }}</span>
                  <el-rate
                    v-model="review.评分"
                    disabled
                    size="small"
                  />
                </div>
              </div>
              <span class="review-date">{{ formatDate(review.评价时间) }}</span>
            </div>
            <div class="review-content">
              {{ review.评价内容 }}
            </div>
          </div>
        </div>

        <el-empty v-else description="暂无评价" />

        <!-- 评价分页 -->
        <div v-if="reviewTotal > 0" class="pagination-container">
          <el-pagination
            v-model:current-page="reviewPage"
            v-model:page-size="reviewPageSize"
            :page-sizes="[5, 10, 20]"
            layout="total, sizes, prev, pager, next"
            :total="reviewTotal"
            @size-change="handleReviewSizeChange"
            @current-change="handleReviewPageChange"
          />
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Picture, ShoppingCart } from '@element-plus/icons-vue'
import axios from 'axios'

const route = useRoute()
const router = useRouter()
const store = useStore()

const loading = ref(false)
const product = ref({})
const quantity = ref(1)
const reviews = ref([])
const reviewPage = ref(1)
const reviewPageSize = ref(5)
const reviewTotal = ref(0)
const averageRating = ref(0)

// 评价提交相关
const reviewForm = ref({
  评分: 5,
  评价内容: ''
})
const submittingReview = ref(false)
const canSubmitReview = ref(false)
const isLoggedIn = ref(false)
const hasPurchased = ref(false)
const hasReviewed = ref(false)
const userOrderId = ref(null)

// 评价数量
const reviewCount = computed(() => reviewTotal.value)

// 获取商品详情
const fetchProductDetail = async () => {
  loading.value = true
  try {
    const productId = route.params.id
    const response = await axios.get(`http://localhost:3000/api/products/${productId}`)
    product.value = response.data.data
  } catch (error) {
    console.error('获取商品详情失败:', error)
    ElMessage.error('获取商品详情失败')
  } finally {
    loading.value = false
  }
}

// 获取商品评价
const fetchReviews = async () => {
  try {
    const productId = route.params.id
    const response = await axios.get('http://localhost:3000/api/reviews', {
      params: {
        商品ID: productId,
        page: reviewPage.value,
        limit: reviewPageSize.value
      }
    })
    reviews.value = response.data.data
    reviewTotal.value = response.data.pagination.total
    averageRating.value = response.data.averageRating || 0
  } catch (error) {
    console.error('获取商品评价失败:', error)
  }
}

// 获取商品图片URL
const getProductImageUrl = (productId) => {
  if (!productId) return ''
  return `http://localhost:3000/images/products/${productId}.png`
}

// 加入购物车
const handleAddToCart = async () => {
  try {
    await store.dispatch('cart/addToCart', {
      productId: product.value.商品ID,
      quantity: quantity.value
    })
    ElMessage.success('已加入购物车')
    quantity.value = 1
  } catch (error) {
    console.error('加入购物车失败:', error)
    ElMessage.error(error.response?.data?.error || '加入购物车失败')
  }
}

// 返回上一页
const goBack = () => {
  router.back()
}

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 检查用户是否可以评价
const checkCanReview = async () => {
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  if (!user || user.身份 !== '客户') {
    isLoggedIn.value = false
    canSubmitReview.value = false
    return
  }
  
  isLoggedIn.value = true
  
  try {
    // 检查是否已购买且订单已完成
    const response = await axios.get('http://localhost:3000/api/customer/orders', {
      params: {
        customerId: user.客户ID,
        status: '已完成'
      }
    })
    
    const orders = response.data.data || []
    const purchasedOrder = orders.find(order => 
      order.OrderDetails?.some(detail => detail.商品ID === parseInt(route.params.id))
    )
    
    if (purchasedOrder) {
      hasPurchased.value = true
      userOrderId.value = purchasedOrder.订单ID
      
      // 检查是否已评价
      const reviewCheckResponse = await axios.get('http://localhost:3000/api/reviews', {
        params: {
          商品ID: route.params.id
        }
      })
      
      // 检查当前用户是否已评价过
      const userReview = reviewCheckResponse.data.data.find(
        review => review.客户ID === user.客户ID
      )
      
      hasReviewed.value = !!userReview
      canSubmitReview.value = !hasReviewed.value
    } else {
      hasPurchased.value = false
      canSubmitReview.value = false
    }
  } catch (error) {
    console.error('检查评价权限失败:', error)
    canSubmitReview.value = false
  }
}

// 提交评价
const submitReview = async () => {
  if (reviewForm.value.评分 < 1 || reviewForm.value.评分 > 5) {
    ElMessage.warning('请选择评分')
    return
  }
  
  submittingReview.value = true
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null')
    await axios.post('http://localhost:3000/api/reviews', {
      订单ID: userOrderId.value,
      商品ID: parseInt(route.params.id),
      客户ID: user.客户ID,
      评分: reviewForm.value.评分,
      评价内容: reviewForm.value.评价内容 || null
    })
    
    ElMessage.success('评价提交成功')
    reviewForm.value.评分 = 5
    reviewForm.value.评价内容 = ''
    hasReviewed.value = true
    canSubmitReview.value = false
    
    // 刷新评价列表
    fetchReviews()
  } catch (error) {
    console.error('提交评价失败:', error)
    ElMessage.error(error.response?.data?.details || '提交评价失败')
  } finally {
    submittingReview.value = false
  }
}

// 评价分页处理
const handleReviewSizeChange = (val) => {
  reviewPageSize.value = val
  fetchReviews()
}

const handleReviewPageChange = (val) => {
  reviewPage.value = val
  fetchReviews()
}

// 初始化
onMounted(() => {
  fetchProductDetail()
  fetchReviews()
  checkCanReview()
})
</script>

<style scoped>
.product-detail-container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.back-button {
  margin-bottom: 20px;
}

.product-info-section {
  display: grid;
  grid-template-columns: 400px 1fr;
  gap: 40px;
  margin-bottom: 30px;
}

.product-image-container {
  width: 100%;
  height: 400px;
  border-radius: 8px;
  overflow: hidden;
  background-color: #f5f7fa;
}

.product-image {
  width: 100%;
  height: 100%;
}

.image-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #909399;
  font-size: 48px;
}

.image-placeholder p {
  font-size: 14px;
  margin-top: 10px;
}

.product-details {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.product-name {
  font-size: 28px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.rating-section {
  display: flex;
  align-items: center;
  gap: 10px;
}

.review-count {
  color: #909399;
  font-size: 14px;
}

.price-section {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 8px;
}

.price-label {
  font-size: 16px;
  color: #606266;
}

.price {
  font-size: 32px;
  font-weight: bold;
  color: #f56c6c;
}

.product-specs {
  margin-top: 10px;
}

.low-stock {
  color: #e6a23c;
  font-weight: 600;
}

.action-buttons {
  display: flex;
  gap: 15px;
  align-items: center;
  margin-top: 20px;
}

.product-description {
  margin-top: 30px;
}

.product-description h3 {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 15px;
  color: #303133;
}

.product-description p {
  font-size: 14px;
  line-height: 1.8;
  color: #606266;
}

.submit-review-section {
  margin-top: 30px;
  margin-bottom: 30px;
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 8px;
}

.submit-review-section h3 {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 20px;
  color: #303133;
}

.reviews-section {
  margin-top: 30px;
}

.reviews-section h3 {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 20px;
  color: #303133;
}

.reviews-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.review-item {
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 8px;
}

.review-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.reviewer-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.reviewer-details {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.reviewer-name {
  font-weight: 600;
  color: #303133;
}

.review-date {
  color: #909399;
  font-size: 14px;
}

.review-content {
  font-size: 14px;
  line-height: 1.6;
  color: #606266;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .product-info-section {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .product-image-container {
    height: 300px;
  }

  .product-name {
    font-size: 22px;
  }

  .price {
    font-size: 26px;
  }

  .action-buttons {
    flex-direction: column;
    align-items: stretch;
  }

  .action-buttons button {
    width: 100%;
  }
}
</style>
