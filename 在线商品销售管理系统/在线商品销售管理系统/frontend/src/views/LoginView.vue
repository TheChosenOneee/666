<template>
  <div class="login-container">
    <div class="login-card">
      <div class="card-header">
        <h1 class="system-title">在线商品销售系统</h1>
        <p class="system-subtitle">Online Shopping System</p>
      </div>
      
      <div class="form-toggle">
        <button 
          :class="['toggle-btn', { active: activeForm === 'login' }]"
          @click="activeForm = 'login'"
        >
          <el-icon><User /></el-icon>
          <span>登录</span>
        </button>
        <button 
          :class="['toggle-btn', { active: activeForm === 'register' }]"
          @click="activeForm = 'register'"
        >
          <el-icon><UserFilled /></el-icon>
          <span>注册</span>
        </button>
      </div>
      
      <transition name="form-fade" mode="out-in">
      
      <!-- 登录表单 -->
      <el-form
        v-if="activeForm === 'login'"
        key="login"
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        label-width="0"
        class="auth-form"
      >
        <el-form-item prop="电子邮箱">
          <el-input
            v-model="loginForm.电子邮箱"
            placeholder="电子邮箱"
          >
            <template #prefix>
              <el-icon><Message /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        
        <el-form-item prop="密码">
          <el-input
            v-model="loginForm.密码"
            type="password"
            placeholder="密码"
            show-password
          >
            <template #prefix>
              <el-icon><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            :loading="loading"
            class="submit-button"
            @click="handleLogin"
          >
            <el-icon v-if="!loading"><Right /></el-icon>
            <span>登录</span>
          </el-button>
        </el-form-item>
      </el-form>
      
      <!-- 注册表单 -->
      <el-form
        v-else
        key="register"
        ref="registerFormRef"
        :model="registerForm"
        :rules="registerRules"
        label-width="0"
        class="auth-form"
      >
        <el-form-item prop="用户名">
          <el-input
            v-model="registerForm.用户名"
            placeholder="用户名"
          >
            <template #prefix>
              <el-icon><User /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        
        <el-form-item prop="密码">
          <el-input
            v-model="registerForm.密码"
            type="password"
            placeholder="密码"
            show-password
          >
            <template #prefix>
              <el-icon><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        
        <el-form-item prop="确认密码">
          <el-input
            v-model="registerForm.确认密码"
            type="password"
            placeholder="确认密码"
            show-password
          >
            <template #prefix>
              <el-icon><Lock /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        
        <el-form-item prop="电子邮箱">
          <el-input
            v-model="registerForm.电子邮箱"
            placeholder="电子邮箱"
          >
            <template #prefix>
              <el-icon><Message /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        
        <el-form-item prop="姓名">
          <el-input
            v-model="registerForm.姓名"
            placeholder="姓名"
          >
            <template #prefix>
              <el-icon><UserFilled /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        
        <el-form-item prop="联系电话">
          <el-input
            v-model="registerForm.联系电话"
            placeholder="联系电话"
          >
            <template #prefix>
              <el-icon><Phone /></el-icon>
            </template>
          </el-input>
        </el-form-item>
        
        <el-form-item prop="地址">
          <el-input
            v-model="registerForm.地址"
            placeholder="地址"
          >
            <template #prefix>
              <el-icon><Location /></el-icon>
            </template>
          </el-input>
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            :loading="loading"
            class="submit-button"
            @click="handleRegister"
          >
            <el-icon v-if="!loading"><Right /></el-icon>
            <span>注册</span>
          </el-button>
        </el-form-item>
      </el-form>
      </transition>
    </div>
  </div>
</template>

<script>
// 使用传统的组件定义方式
export default {
  name: 'LoginView'
}
</script>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Message, UserFilled, Phone, Location, Right } from '@element-plus/icons-vue'
import axios from 'axios'

const router = useRouter()
const loginFormRef = ref(null)
const registerFormRef = ref(null)
const loading = ref(false)
const activeForm = ref('login')

const loginForm = reactive({
  电子邮箱: '',
  密码: ''
})

const registerForm = reactive({
  用户名: '',
  密码: '',
  确认密码: '',
  电子邮箱: '',
  姓名: '',
  联系电话: '',
  地址: ''
})

const loginRules = {
  电子邮箱: [
    { required: true, message: '请输入电子邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的电子邮箱地址', trigger: 'blur' }
  ],
  密码: [
    { required: true, message: '请输入密码', trigger: 'blur' }
  ]
}

//校验注册表单密码字段，确保输入不为空，并触发确认密码校验。
const validatePass = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请输入密码'))
  } else {
    if (registerForm.确认密码 !== '') {
      registerFormRef.value.validateField('确认密码')
    }
    callback()
  }
}

//校验注册表单确认密码字段，确保输入不为空且与密码一致。
const validatePass2 = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== registerForm.密码) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

//校验注册表单确认用户名、密码、电子邮箱符合格式。
const registerRules = {
  用户名: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '长度在 3 到 20 个字符', trigger: 'blur' }
  ],
  密码: [
    { required: true, validator: validatePass, trigger: 'blur' },
    { min: 6, message: '密码长度至少为 6 个字符', trigger: 'blur' }
  ],
  确认密码: [
    { required: true, validator: validatePass2, trigger: 'blur' }
  ],
  电子邮箱: [
    { required: true, message: '请输入电子邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的电子邮箱地址', trigger: 'blur' }
  ],
  姓名: [
    { required: true, message: '请输入姓名', trigger: 'blur' }
  ],
  联系电话: [
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }
  ]
}

//处理用户登录流程，包括表单校验、发送登录请求、处理响应、补充客户信息，并根据身份重定向页面。
const handleLogin = async () => {
  if (!loginFormRef.value) return
  
  await loginFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        console.log('发送登录请求:', {
          url: 'http://localhost:3000/api/auth/login',
          data: loginForm
        })
        
        const response = await axios.post('http://localhost:3000/api/auth/login', loginForm)
        console.log('登录响应完整数据:', {
          status: response.status,
          statusText: response.statusText,
          data: response.data,
          headers: response.headers
        })
        
        if (response.data && response.data.user) {
          const userData = response.data.user
          // 检查用户数据中是否包含身份字段
          console.log('用户数据:', {
            userId: userData.用户ID,
            身份: userData.身份,
            rawData: userData
          })
          
          if (!userData.身份) {
            console.error('登录响应中缺少身份字段')
            ElMessage.error('登录失败：用户数据不完整')
            return
          }
          
          // 如果是客户身份，但缺少客户信息，尝试获取完整的客户信息
          if (userData.身份 === '客户' && userData.客户ID) {
            try {
              console.log('尝试获取完整的客户信息...')
              const customerResponse = await axios.get(`http://localhost:3000/api/customers/${userData.客户ID}`)
              if (customerResponse.data && customerResponse.data.data) {
                const customerData = customerResponse.data.data
                console.log('获取到的客户信息:', customerData)
                
                // 补充客户信息到用户数据中
                userData.姓名 = customerData.姓名 || userData.姓名
                userData.联系电话 = customerData.联系电话 || userData.联系电话
                userData.地址 = customerData.地址 || userData.地址
                userData.会员等级 = customerData.会员等级 || userData.会员等级
                
                // 添加一个标记，表示这是从数据库获取的默认信息
                userData.isDefaultInfo = true
                
                console.log('补充后的用户数据:', userData)
              }
            } catch (customerError) {
              console.error('获取客户信息失败:', customerError)
              // 不影响登录流程，继续使用现有数据
            }
          }
          
          // handleLogin 函数内，登录成功后保存用户信息
          localStorage.setItem('user', JSON.stringify(userData))
          ElMessage.success('登录成功')
          // 根据用户身份重定向到不同页面
          if (userData.身份 === '管理') {
            console.log('用户身份为管理，重定向到商品管理页面')
            router.push('/products')
          } else {
            console.log('用户身份为客户，重定向到商品购买页面')
            router.push('/shop')
          }
        } else {
          console.error('登录响应数据格式不正确')
          ElMessage.error('登录失败：服务器返回数据格式不正确')
        }
      } catch (error) {
        console.error('登录失败详情:', {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          message: error.message,
          config: {
            url: error.config?.url,
            method: error.config?.method,
            data: error.config?.data
          }
        })
        
        if (error.response) {
          // 服务器返回了错误响应
          ElMessage.error(error.response.data?.error || `登录失败(${error.response.status}): ${error.response.statusText}`)
        } else if (error.request) {
          // 请求已发送但没有收到响应
          ElMessage.error('登录失败：无法连接到服务器，请检查服务器是否启动')
        } else {
          // 请求配置出错
          ElMessage.error('登录失败：' + error.message)
        }
      } finally {
        loading.value = false
      }
    }
  })
}

//处理用户注册流程，包括表单校验、发送注册请求、处理响应，并自动跳转到商品购买页面。
const handleRegister = async () => {
  if (!registerFormRef.value) return
  
  await registerFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        // 准备注册数据（不包含确认密码字段）
        const registerData = {
          用户名: registerForm.用户名,
          密码: registerForm.密码,
          电子邮箱: registerForm.电子邮箱,
          姓名: registerForm.姓名,
          联系电话: registerForm.联系电话,
          地址: registerForm.地址
        }
        
        console.log('发送注册请求:', {
          url: 'http://localhost:3000/api/auth/register',
          data: registerData
        })
        
        // 添加超时设置，避免请求无响应
        const response = await axios.post('http://localhost:3000/api/auth/register', registerData, {
          timeout: 10000 // 10秒超时
        })
        console.log('注册响应完整数据:', response)
        
        if (response.data && response.data.user) {
          const userData = response.data.user
          
          // handleRegister 函数内，注册成功后保存用户信息
          localStorage.setItem('user', JSON.stringify(userData))
          ElMessage.success('注册成功')
          
          // 注册成功后自动跳转到商品购买页面
          router.push('/shop')
        } else {
          console.error('注册响应数据格式不正确', response.data)
          // 显示更详细的错误信息
          const errorMsg = response.data?.error || '服务器返回数据格式不正确'
          console.error('响应错误信息:', errorMsg)
          ElMessage.error('注册失败：' + errorMsg)
        }
      } catch (error) {
        console.error('注册失败详情:', {
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          message: error.message,
          stack: error.stack
        })
        
        if (error.response) {
          // 服务器返回了错误响应
          const errorMsg = error.response.data?.error || error.response.data?.details || `注册失败(${error.response.status}): ${error.response.statusText}`
          console.error('服务器响应错误:', errorMsg, error.response.data)
          ElMessage.error(errorMsg)
          // 在页面上显示详细错误
          showDetailedError(errorMsg)
        } else if (error.request) {
          // 请求已发送但没有收到响应
          console.error('服务器无响应:', error.request)
          const errorMsg = '注册失败：无法连接到服务器，请检查服务器是否启动'
          ElMessage.error(errorMsg)
          showDetailedError(errorMsg)
        } else {
          // 请求配置错误
          console.error('请求配置错误:', error.message)
          const errorMsg = '注册失败：' + error.message
          ElMessage.error(errorMsg)
          showDetailedError(errorMsg)
        }
      } finally {
        loading.value = false
      }
    }
  })
}

//显示详细的错误信息到界面和控制台。
const showDetailedError = (message) => {
  // 在控制台输出详细错误信息
  console.error('注册失败详情:', message)
  // 也可以在界面上显示详细错误信息
  ElMessage({
    type: 'error',
    message,
    duration: 5000, // 显示5秒
    showClose: true
  })
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
  position: relative;
  overflow: hidden;
}

/* 添加动态背景效果 */
.login-container::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px);
  background-size: 50px 50px;
  animation: backgroundMove 20s linear infinite;
}

@keyframes backgroundMove {
  0% {
    transform: translate(0, 0);
  }
  100% {
    transform: translate(50px, 50px);
  }
}

.login-card {
  width: 100%;
  max-width: 440px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  padding: 40px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  position: relative;
  z-index: 1;
  animation: cardSlideIn 0.6s ease-out;
}

@keyframes cardSlideIn {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.card-header {
  text-align: center;
  margin-bottom: 30px;
}

.system-title {
  margin: 0;
  font-size: 32px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 1px;
  animation: titleFadeIn 0.8s ease-out 0.2s both;
}

.system-subtitle {
  margin: 8px 0 0 0;
  font-size: 14px;
  color: #999;
  font-weight: 300;
  letter-spacing: 2px;
  animation: titleFadeIn 0.8s ease-out 0.4s both;
}

@keyframes titleFadeIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.form-toggle {
  display: flex;
  gap: 10px;
  margin-bottom: 30px;
  background: #f5f7fa;
  padding: 6px;
  border-radius: 12px;
}

.toggle-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 20px;
  border: none;
  background: transparent;
  color: #606266;
  font-size: 15px;
  font-weight: 500;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.toggle-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  opacity: 0;
  transition: opacity 0.3s ease;
  z-index: -1;
}

.toggle-btn:hover {
  color: #667eea;
  transform: translateY(-2px);
}

.toggle-btn.active {
  color: white;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.toggle-btn.active::before {
  opacity: 1;
}

.toggle-btn .el-icon {
  font-size: 18px;
}

/* 表单过渡动画 */
.form-fade-enter-active,
.form-fade-leave-active {
  transition: all 0.3s ease;
}

.form-fade-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.form-fade-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

.auth-form {
  padding: 10px 0;
}

.auth-form :deep(.el-form-item) {
  margin-bottom: 24px;
}

.auth-form :deep(.el-input__wrapper) {
  padding: 12px 15px;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
}

.auth-form :deep(.el-input__wrapper:hover) {
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.15);
}

.auth-form :deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.25);
}

.auth-form :deep(.el-input__prefix) {
  color: #909399;
  font-size: 18px;
}

.auth-form :deep(.el-input__inner) {
  font-size: 15px;
}

.submit-button {
  width: 100%;
  height: 48px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 10px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
  transition: all 0.3s ease;
  margin-top: 10px;
}

.submit-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(102, 126, 234, 0.5);
}

.submit-button:active {
  transform: translateY(0);
}

.submit-button .el-icon {
  margin-right: 8px;
  font-size: 18px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .login-card {
    padding: 30px 20px;
  }
  
  .system-title {
    font-size: 26px;
  }
  
  .system-subtitle {
    font-size: 12px;
  }
}

/* 错误提示样式优化 */
.auth-form :deep(.el-form-item__error) {
  font-size: 13px;
  padding-top: 4px;
  animation: errorShake 0.3s ease;
}

@keyframes errorShake {
  0%, 100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-5px);
  }
  75% {
    transform: translateX(5px);
  }
}
</style>