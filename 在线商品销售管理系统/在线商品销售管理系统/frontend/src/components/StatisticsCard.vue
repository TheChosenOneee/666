<template>
  <el-card 
    class="statistics-card" 
    :class="{ 'clickable': clickable }"
    @click="handleClick"
    :body-style="{ padding: '20px' }"
  >
    <div class="card-content">
      <div class="card-info">
        <div class="card-title">{{ title }}</div>
        <div class="card-value">{{ value }}</div>
      </div>
      <div class="card-icon" :style="{ backgroundColor: color }">
        <el-icon :size="32">
          <component :is="iconComponent" />
        </el-icon>
      </div>
    </div>
  </el-card>
</template>

<script setup>
import { computed, defineProps, defineEmits } from 'vue'
import { Money, Document, User, Warning, Clock } from '@element-plus/icons-vue'

const props = defineProps({
  title: {
    type: String,
    required: true
  },
  value: {
    type: [String, Number],
    required: true
  },
  icon: {
    type: String,
    default: 'Document'
  },
  color: {
    type: String,
    default: '#409EFF'
  },
  clickable: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['click'])

const iconComponent = computed(() => {
  const iconMap = {
    Money,
    Document,
    User,
    Warning,
    Clock
  }
  return iconMap[props.icon] || Document
})

const handleClick = () => {
  if (props.clickable) {
    emit('click')
  }
}
</script>

<style scoped>
.statistics-card {
  transition: all 0.3s ease;
}

.statistics-card.clickable {
  cursor: pointer;
}

.statistics-card.clickable:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.card-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-info {
  flex: 1;
}

.card-title {
  font-size: 14px;
  color: #909399;
  margin-bottom: 10px;
}

.card-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
}

.card-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  color: white;
}
</style>
