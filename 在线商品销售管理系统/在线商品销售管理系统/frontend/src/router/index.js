import { createRouter, createWebHistory } from 'vue-router'
import { ElMessage } from 'element-plus'

// Eager load only the login view for faster initial load
import LoginView from '../views/LoginView.vue'

// Lazy load all other views for better performance
// These will be loaded on-demand when the route is accessed
const Orders = () => import(/* webpackChunkName: "admin" */ '../views/Orders.vue')
const Customers = () => import(/* webpackChunkName: "admin" */ '../views/Customers.vue')
const Products = () => import(/* webpackChunkName: "admin" */ '../views/Products.vue')
const StockLogs = () => import(/* webpackChunkName: "admin" */ '../views/StockLogs.vue')
const Dashboard = () => import(/* webpackChunkName: "admin" */ '../views/Dashboard.vue')
const ReviewManagement = () => import(/* webpackChunkName: "admin" */ '../views/ReviewManagement.vue')

const ShopView = () => import(/* webpackChunkName: "customer" */ '../views/ShopView.vue')
const CustomerProfile = () => import(/* webpackChunkName: "customer" */ '../views/CustomerProfile.vue')
const ShoppingCart = () => import(/* webpackChunkName: "customer" */ '../views/ShoppingCart.vue')
const CustomerOrders = () => import(/* webpackChunkName: "customer" */ '../views/CustomerOrders.vue')
const ProductDetail = () => import(/* webpackChunkName: "customer" */ '../views/ProductDetail.vue')

const routes = [
  {
    path: '/login',
    name: 'LoginView',
    component: LoginView,
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    redirect: () => {
      const user = JSON.parse(localStorage.getItem('user') || 'null')
      return user?.身份 === '管理' ? '/dashboard' : '/shop'
    },
    meta: { requiresAuth: true }
  },
  {
    path: '/shop',
    name: 'Shop',
    component: ShopView,
    meta: { requiresAuth: true, requiresCustomer: true }
  },
  {
    path: '/profile',
    name: 'CustomerProfile',
    component: CustomerProfile,
    meta: { requiresAuth: true, requiresCustomer: true }
  },
  {
    path: '/cart',
    name: 'ShoppingCart',
    component: ShoppingCart,
    meta: { requiresAuth: true, requiresCustomer: true }
  },
  {
    path: '/customer/orders',
    name: 'CustomerOrders',
    component: CustomerOrders,
    meta: { requiresAuth: true, requiresCustomer: true }
  },
  {
    path: '/product/:id',
    name: 'ProductDetail',
    component: ProductDetail,
    meta: { requiresAuth: true, requiresCustomer: true }
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: Dashboard,
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/products',
    name: 'Products',
    component: Products,
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/orders',
    name: 'Orders',
    component: Orders,
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/customers',
    name: 'Customers',
    component: Customers,
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/stock-logs',
    name: 'StockLogs',
    component: StockLogs,
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/reviews',
    name: 'ReviewManagement',
    component: ReviewManagement,
    meta: { requiresAuth: true, requiresAdmin: true }
  }
]

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes
})

// 路由守卫
router.beforeEach((_to, from, next) => {
  const user = JSON.parse(localStorage.getItem('user') || 'null')

  if (_to.meta.requiresAuth && !user) {
    // 需要登录但未登录，重定向到登录页
    next('/login')
  } else if (_to.path === '/login' && user) {
    // 已登录但访问登录页，重定向到首页
    next('/')
  } else if (_to.meta.requiresAdmin && user?.身份 !== '管理') {
    // 需要管理员权限但不是管理员，重定向到商品购买页面
    ElMessage.warning('您没有权限访问该页面')
    next('/shop')
  } else if (_to.meta.requiresCustomer && user?.身份 === '管理') {
    // 需要客户权限但是管理员，重定向到管理员首页
    ElMessage.warning('管理员无法访问商品订购页面')
    next('/dashboard')
  } else {
    // 其他情况都允许访问
    next()
  }
})

export default router