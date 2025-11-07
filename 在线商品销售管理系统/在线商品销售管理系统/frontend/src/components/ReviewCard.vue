<template>
  <div class="review-card">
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
</template>

<script setup>
import { defineProps } from 'vue'

defineProps({
  review: {
    type: Object,
    required: true
  }
})

const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
</script>

<style scoped>
.review-card {
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 8px;
  margin-bottom: 15px;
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
</style>
