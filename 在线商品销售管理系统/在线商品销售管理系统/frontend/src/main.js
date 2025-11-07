import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import App from './App.vue'
import router from './router'
import store from './store'
import './assets/styles/responsive.css'
import './assets/lazyLoad.css'
import lazyLoad from './directives/lazyLoad'
import errorHandler from './utils/errorHandler'

// 抑制ResizeObserver错误（Element Plus已知问题）
const debounce = (fn, delay) => {
    let timer = null
    return function (...args) {
        clearTimeout(timer)
        timer = setTimeout(() => fn.apply(this, args), delay)
    }
}

const _ResizeObserver = window.ResizeObserver
window.ResizeObserver = class ResizeObserver extends _ResizeObserver {
    constructor(callback) {
        callback = debounce(callback, 20)
        super(callback)
    }
}

const app = createApp(App)

// 全局错误处理
app.config.errorHandler = (err, vm, info) => {
    errorHandler.handleVueError(err, vm, info)
}

// 全局警告处理（开发环境）
if (process.env.NODE_ENV === 'development') {
    app.config.warnHandler = (msg, vm, trace) => {
        console.warn('Vue警告:', msg)
        console.warn('组件:', vm)
        console.warn('追踪:', trace)
    }
}

// 处理未捕获的Promise拒绝
window.addEventListener('unhandledrejection', (event) => {
    errorHandler.handleUnhandledRejection(event)
})

// 处理全局JavaScript错误
window.addEventListener('error', (event) => {
    errorHandler.handleGlobalError(
        event.message,
        event.filename,
        event.lineno,
        event.colno,
        event.error
    )
})

// 处理ResizeObserver错误（Element Plus相关）
// 这个错误是Element Plus的已知问题，不影响功能
const resizeObserverErrorHandler = (event) => {
    const resizeObserverErrDiv = document.getElementById('webpack-dev-server-client-overlay')
    const resizeObserverErr = event.message || event.reason?.message || ''
    if (resizeObserverErr.includes('ResizeObserver loop')) {
        event.stopImmediatePropagation()
        event.preventDefault()
        if (resizeObserverErrDiv) {
            resizeObserverErrDiv.style.display = 'none'
        }
        return false
    }
}

window.addEventListener('error', resizeObserverErrorHandler)
window.addEventListener('unhandledrejection', resizeObserverErrorHandler)

// 处理Yjs和扩展相关错误
window.addEventListener('error', (event) => {
    const message = event.message || ''
    if (message.includes('Yjs was already imported') ||
        message.includes('constructor checks') ||
        event.filename && event.filename.includes('content.js')) {
        event.stopImmediatePropagation()
        event.preventDefault()
        return false
    }
})

// Register global directives
app.directive('lazy', lazyLoad)

app.use(ElementPlus)
app.use(store)
app.use(router)

app.mount('#app') 