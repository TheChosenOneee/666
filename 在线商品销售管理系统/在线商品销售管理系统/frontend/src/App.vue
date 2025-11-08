<template>
  <div v-if="!isLoginPage">
    <el-container class="app-container">
      <!-- 侧边栏 - 桌面端 -->
      <el-aside width="200px" class="desktop-sidebar">
        <el-menu
          router
          :default-active="$route.path"
          class="el-menu-vertical"
          background-color="#304156"
          text-color="#bfcbd9"
          active-text-color="#409EFF"
        >
          <!-- 管理员菜单 -->
          <template v-if="currentUser?.身份 === '管理'">
            <el-menu-item index="/dashboard">
              <el-icon><DataAnalysis /></el-icon>
              <span>数据统计</span>
            </el-menu-item>
            <el-menu-item index="/products">
              <el-icon><Goods /></el-icon>
              <span>商品管理</span>
            </el-menu-item>
            <el-menu-item index="/orders">
              <el-icon><List /></el-icon>
              <span>订单管理</span>
            </el-menu-item>
            <el-menu-item index="/customers">
              <el-icon><User /></el-icon>
              <span>客户管理</span>
            </el-menu-item>
            <el-menu-item index="/reviews">
              <el-icon><ChatDotRound /></el-icon>
              <span>评价管理</span>
            </el-menu-item>
            <el-menu-item index="/stock-logs">
              <el-icon><Document /></el-icon>
              <span>库存日志</span>
            </el-menu-item>
          </template>
          
          <!-- 客户菜单 -->
          <template v-else>
            <el-menu-item index="/shop">
              <el-icon><ShoppingCart /></el-icon>
              <span>商品购买</span>
            </el-menu-item>
            <el-menu-item index="/cart">
              <el-icon><ShoppingCart /></el-icon>
              <span>购物车</span>
            </el-menu-item>
            <el-menu-item index="/customer/orders">
              <el-icon><List /></el-icon>
              <span>我的订单</span>
            </el-menu-item>
            <el-menu-item index="/profile">
              <el-icon><User /></el-icon>
              <span>个人中心</span>
            </el-menu-item>
          </template>
        </el-menu>
      </el-aside>
      
      <el-container>
        <el-header>
          <div class="header-content">
            <!-- 汉堡菜单按钮 - 移动端 -->
            <el-button 
              class="hamburger-menu"
              :icon="Menu"
              circle
              @click="showMobileMenu = true"
              title="菜单"
            />
            
            <h2>体育用品销售系统</h2>
            <div class="header-actions">
              <!-- 购物车图标 - 仅客户端显示 -->
              <el-badge 
                v-if="currentUser?.身份 !== '管理'" 
                :value="cartItemCount" 
                :hidden="cartItemCount === 0"
                class="cart-badge"
              >
                <el-button 
                  :icon="ShoppingCart" 
                  circle 
                  @click="handleCartClick"
                  class="cart-button"
                  title="购物车"
                />
              </el-badge>
              
              <!-- 用户下拉菜单 -->
              <el-dropdown @command="handleCommand">
                <span class="user-dropdown">
                  {{ currentUser?.用户名 || '用户' }}
                  <el-icon class="el-icon--right"><arrow-down /></el-icon>
                </span>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item v-if="currentUser?.身份 !== '管理'" command="profile">个人中心</el-dropdown-item>
                    <el-dropdown-item command="logout">退出登录</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>
        </el-header>
        <el-main>
          <router-view></router-view>
        </el-main>
      </el-container>
    </el-container>
    
    <!-- 移动端抽屉菜单 -->
    <el-drawer
      v-model="showMobileMenu"
      direction="ltr"
      :size="280"
      class="mobile-menu-drawer"
    >
      <template #header>
        <h3>菜单</h3>
      </template>
      <el-menu
        router
        :default-active="$route.path"
        class="mobile-menu"
        @select="showMobileMenu = false"
      >
        <!-- 管理员菜单 -->
        <template v-if="currentUser?.身份 === '管理'">
          <el-menu-item index="/dashboard">
            <el-icon><DataAnalysis /></el-icon>
            <span>数据统计</span>
          </el-menu-item>
          <el-menu-item index="/products">
            <el-icon><Goods /></el-icon>
            <span>商品管理</span>
          </el-menu-item>
          <el-menu-item index="/orders">
            <el-icon><List /></el-icon>
            <span>订单管理</span>
          </el-menu-item>
          <el-menu-item index="/customers">
            <el-icon><User /></el-icon>
            <span>客户管理</span>
          </el-menu-item>
          <el-menu-item index="/reviews">
            <el-icon><ChatDotRound /></el-icon>
            <span>评价管理</span>
          </el-menu-item>
          <el-menu-item index="/stock-logs">
            <el-icon><Document /></el-icon>
            <span>库存日志</span>
          </el-menu-item>
        </template>
        
        <!-- 客户菜单 -->
        <template v-else>
          <el-menu-item index="/shop">
            <el-icon><ShoppingCart /></el-icon>
            <span>商品购买</span>
          </el-menu-item>
          <el-menu-item index="/cart">
            <el-icon><ShoppingCart /></el-icon>
            <span>购物车</span>
          </el-menu-item>
          <el-menu-item index="/customer/orders">
            <el-icon><List /></el-icon>
            <span>我的订单</span>
          </el-menu-item>
          <el-menu-item index="/profile">
            <el-icon><User /></el-icon>
            <span>个人中心</span>
          </el-menu-item>
        </template>
      </el-menu>
    </el-drawer>
    
    <!-- 底部导航栏 - 移动端 -->
    <div class="bottom-navigation">
      <!-- 管理员底部导航 -->
      <template v-if="currentUser?.身份 === '管理'">
        <div 
          class="nav-item"
          :class="{ active: $route.path === '/dashboard' }"
          @click="router.push('/dashboard')"
        >
          <el-icon><DataAnalysis /></el-icon>
          <span>统计</span>
        </div>
        <div 
          class="nav-item"
          :class="{ active: $route.path === '/products' }"
          @click="router.push('/products')"
        >
          <el-icon><Goods /></el-icon>
          <span>商品</span>
        </div>
        <div 
          class="nav-item"
          :class="{ active: $route.path === '/orders' }"
          @click="router.push('/orders')"
        >
          <el-icon><List /></el-icon>
          <span>订单</span>
        </div>
        <div 
          class="nav-item"
          :class="{ active: $route.path === '/customers' }"
          @click="router.push('/customers')"
        >
          <el-icon><User /></el-icon>
          <span>客户</span>
        </div>
      </template>
      
      <!-- 客户底部导航 -->
      <template v-else>
        <div 
          class="nav-item"
          :class="{ active: $route.path === '/shop' }"
          @click="router.push('/shop')"
        >
          <el-icon><ShoppingCart /></el-icon>
          <span>购物</span>
        </div>
        <div 
          class="nav-item"
          :class="{ active: $route.path === '/cart' }"
          @click="router.push('/cart')"
        >
          <el-badge 
            :value="cartItemCount" 
            :hidden="cartItemCount === 0"
            class="nav-badge"
          >
            <el-icon><ShoppingCart /></el-icon>
          </el-badge>
          <span>购物车</span>
        </div>
        <div 
          class="nav-item"
          :class="{ active: $route.path === '/customer/orders' }"
          @click="router.push('/customer/orders')"
        >
          <el-icon><List /></el-icon>
          <span>订单</span>
        </div>
        <div 
          class="nav-item"
          :class="{ active: $route.path === '/profile' }"
          @click="router.push('/profile')"
        >
          <el-icon><User /></el-icon>
          <span>我的</span>
        </div>
      </template>
    </div>
    
    <!-- 购物车侧边栏 -->
    <ShoppingCartDrawer v-model="showCartDrawer" />
  </div>
  <router-view v-else></router-view>
</template>

<script setup>
import { computed, ref, onMounted, watch, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useStore } from 'vuex'
import { List, User, Goods, Document, ArrowDown, ShoppingCart, DataAnalysis, Menu, ChatDotRound } from '@element-plus/icons-vue'
import { ElMessageBox } from 'element-plus'
import ShoppingCartDrawer from './components/ShoppingCartDrawer.vue'

const router = useRouter()
const route = useRoute()
const store = useStore()
const currentUser = ref(null)
const showCartDrawer = ref(false)
const showMobileMenu = ref(false)

// 判断是否是登录页
const isLoginPage = computed(() => route.path === '/login')

// 获取购物车商品数量
const cartItemCount = computed(() => {
  if (currentUser.value?.身份 === '管理') {
    return 0
  }
  return store.getters['cart/cartItemCount'] || 0
})

// 监听localStorage变化的函数
const handleStorageChange = (event) => {
  if (event.key === 'user') {
    try {
      if (event.newValue) {
        currentUser.value = JSON.parse(event.newValue)
        console.log('用户信息已更新:', currentUser.value)
      } else {
        currentUser.value = null
        console.log('用户已登出')
      }
    } catch (error) {
      console.error('解析用户信息失败:', error)
    }
  }
}

// 获取当前用户信息
onMounted(async () => {
  // 初始化时从localStorage获取用户信息
  const userStr = localStorage.getItem('user')
  if (userStr) {
    try {
      currentUser.value = JSON.parse(userStr)
      console.log('初始化用户信息:', currentUser.value)
      
      // 如果是客户，初始化时加载购物车数据
      if (currentUser.value?.身份 !== '管理') {
        try {
          await store.dispatch('cart/fetchCart')
        } catch (error) {
          console.error('初始化购物车失败:', error)
        }
      }
    } catch (error) {
      console.error('解析用户信息失败:', error)
      localStorage.removeItem('user')
      router.push('/login')
    }
  }
  
  // 添加storage事件监听，当其他页面修改localStorage时更新用户信息
  window.addEventListener('storage', handleStorageChange)
})

// 组件卸载前移除事件监听
onBeforeUnmount(() => {
  window.removeEventListener('storage', handleStorageChange)
})

// 监听路由变化，每次路由变化时重新获取用户信息
watch(route, async () => {
  const userStr = localStorage.getItem('user')
  if (userStr) {
    try {
      currentUser.value = JSON.parse(userStr)
      // 如果是客户，加载购物车数据
      if (currentUser.value?.身份 !== '管理') {
        try {
          await store.dispatch('cart/fetchCart')
        } catch (error) {
          console.error('获取购物车失败:', error)
        }
      }
    } catch (error) {
      console.error('解析用户信息失败:', error)
    }
  } else {
    currentUser.value = null
  }
})

// 处理购物车图标点击
const handleCartClick = () => {
  showCartDrawer.value = true
}

// 处理下拉菜单命令
const handleCommand = (command) => {
  if (command === 'logout') {
    ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }).then(() => {
      localStorage.removeItem('user')
      currentUser.value = null
      router.push('/login')
    })
  } else if (command === 'profile') {
    router.push('/profile')
  }
}
</script>

<style>
.app-container {
  height: 100vh;
}

.el-aside {
  background-color: #304156;
}

.desktop-sidebar {
  display: block;
}

.el-menu {
  border-right: none;
}

.el-header {
  background-color: #fff;
  border-bottom: 1px solid #e6e6e6;
  padding: 0 20px;
}

.header-content {
  height: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* 汉堡菜单按钮 - 默认隐藏 */
.hamburger-menu {
  display: none;
  min-width: 44px;
  min-height: 44px;
  width: 44px;
  height: 44px;
  font-size: 20px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.cart-badge {
  display: flex;
  align-items: center;
}

.cart-button {
  font-size: 20px;
  min-width: 44px;
  min-height: 44px;
  width: 44px;
  height: 44px;
}

.cart-button:hover {
  color: #409EFF;
  border-color: #409EFF;
}

.user-dropdown {
  cursor: pointer;
  display: flex;
  align-items: center;
  color: #606266;
  min-height: 44px;
  padding: 0 10px;
}

.el-main {
  background-color: #f0f2f5;
  padding: 20px;
}

/* 购物车徽章样式 */
:deep(.el-badge__content) {
  background-color: #f56c6c;
  border: none;
  font-size: 12px;
  height: 18px;
  line-height: 18px;
  padding: 0 6px;
}

/* 移动端抽屉菜单样式 */
.mobile-menu-drawer {
  display: none;
}

.mobile-menu {
  border-right: none;
}

.mobile-menu .el-menu-item {
  min-height: 50px;
  line-height: 50px;
  font-size: 16px;
}

.mobile-menu .el-icon {
  font-size: 20px;
  margin-right: 12px;
}

/* 底部导航栏 - 默认隐藏 */
.bottom-navigation {
  display: none;
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  background-color: #fff;
  border-top: 1px solid #e6e6e6;
  z-index: 1000;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
}

.bottom-navigation .nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #909399;
  transition: all 0.3s;
  min-height: 60px;
  min-width: 44px;
  position: relative;
}

.bottom-navigation .nav-item .el-icon {
  font-size: 24px;
  margin-bottom: 2px;
}

.bottom-navigation .nav-item span {
  font-size: 12px;
}

.bottom-navigation .nav-item.active {
  color: #409EFF;
}

.bottom-navigation .nav-item:active {
  background-color: #f5f7fa;
}

.bottom-navigation .nav-badge {
  position: relative;
}

.bottom-navigation .nav-badge :deep(.el-badge__content) {
  top: -8px;
  right: -12px;
}

/* 响应式设计 - 平板 */
@media (max-width: 768px) {
  /* 隐藏桌面侧边栏 */
  .desktop-sidebar {
    display: none !important;
  }
  
  /* 显示汉堡菜单按钮 */
  .hamburger-menu {
    display: inline-flex;
  }
  
  /* 显示移动端抽屉菜单 */
  .mobile-menu-drawer {
    display: block;
  }
  
  /* 显示底部导航栏 */
  .bottom-navigation {
    display: flex;
  }
  
  /* 调整主内容区域，为底部导航栏留出空间 */
  .el-main {
    padding: 15px;
    padding-bottom: 75px;
  }
  
  .header-content h2 {
    font-size: 18px;
  }
  
  .header-actions {
    gap: 10px;
  }
  
  .cart-button {
    min-width: 44px;
    min-height: 44px;
    width: 44px;
    height: 44px;
    font-size: 18px;
  }
}

/* 响应式设计 - 手机 */
@media (max-width: 480px) {
  .header-content h2 {
    font-size: 16px;
  }
  
  .user-dropdown {
    font-size: 14px;
  }
  
  .el-main {
    padding: 10px;
    padding-bottom: 70px;
  }
  
  .bottom-navigation .nav-item .el-icon {
    font-size: 22px;
  }
  
  .bottom-navigation .nav-item span {
    font-size: 11px;
  }
}

/* 确保所有可点击元素最小尺寸为 44x44px */
.el-button {
  min-width: 44px;
  min-height: 44px;
}

.el-menu-item {
  min-height: 50px;
  line-height: 50px;
}

/* 下拉菜单项最小高度 */
:deep(.el-dropdown-menu__item) {
  min-height: 44px;
  line-height: 44px;
  padding: 0 20px;
}
</style>