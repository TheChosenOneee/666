import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '../router'

// 创建axios实例
const service = axios.create({
    baseURL: 'http://localhost:3000/api',
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json;charset=UTF-8'
    }
})

// 请求拦截器
service.interceptors.request.use(
    config => {
        // 从localStorage获取token
        const token = localStorage.getItem('token')
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`
        }
        return config
    },
    error => {
        console.error('请求错误:', error)
        return Promise.reject(error)
    }
)

// 响应拦截器
service.interceptors.response.use(
    response => {
        return response.data
    },
    error => {
        console.error('响应错误:', error)

        // 处理网络错误
        if (!error.response) {
            if (error.code === 'ECONNABORTED') {
                ElMessage.error('请求超时，请检查网络连接')
            } else if (error.message === 'Network Error') {
                ElMessage.error('网络连接失败，请检查网络')
            } else {
                ElMessage.error('请求失败，请稍后重试')
            }
            return Promise.reject(error)
        }

        // 处理HTTP错误状态码
        const { status, data } = error.response

        switch (status) {
            case 400:
                ElMessage.error(data?.error || data?.message || '请求参数错误')
                break
            case 401:
                ElMessage.error('登录已过期，请重新登录')
                localStorage.removeItem('token')
                localStorage.removeItem('user')
                router.push('/login')
                break
            case 403:
                ElMessage.error('权限不足，无法访问')
                break
            case 404:
                ElMessage.error('请求的资源不存在')
                break
            case 409:
                ElMessage.error(data?.error || data?.message || '数据冲突')
                break
            case 422:
                ElMessage.error(data?.error || data?.message || '数据验证失败')
                break
            case 500:
                ElMessage.error(data?.error || data?.message || '服务器错误，请稍后重试')
                break
            case 502:
                ElMessage.error('网关错误，请稍后重试')
                break
            case 503:
                ElMessage.error('服务暂时不可用，请稍后重试')
                break
            case 504:
                ElMessage.error('网关超时，请稍后重试')
                break
            default:
                ElMessage.error(data?.error || data?.message || `请求失败 (${status})`)
        }

        return Promise.reject(error)
    }
)

export default service
