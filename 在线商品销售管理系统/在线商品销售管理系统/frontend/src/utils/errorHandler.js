import { ElMessage, ElNotification } from 'element-plus'

/**
 * 全局错误处理器
 */
class ErrorHandler {
    constructor() {
        this.errorLog = []
        this.maxLogSize = 100
    }

    /**
     * 处理Vue错误
     */
    handleVueError(err, vm, info) {
        console.error('Vue错误:', err)
        console.error('组件:', vm)
        console.error('错误信息:', info)

        this.logError({
            type: 'Vue Error',
            error: err,
            component: vm?.$options?.name || 'Unknown',
            info: info,
            timestamp: new Date().toISOString()
        })

        // 显示用户友好的错误消息
        ElMessage.error('页面出现错误，请刷新后重试')
    }

    /**
     * 处理Promise未捕获的错误
     */
    handleUnhandledRejection(event) {
        // 忽略浏览器扩展相关的错误
        if (this.isExtensionError(event.reason)) {
            event.preventDefault()
            return
        }

        // 忽略content.js相关的错误
        if (event.reason && event.reason.toString &&
            event.reason.toString().includes('content.js')) {
            event.preventDefault()
            return
        }

        console.error('未处理的Promise拒绝:', event.reason)

        this.logError({
            type: 'Unhandled Promise Rejection',
            error: event.reason,
            timestamp: new Date().toISOString()
        })

        // 防止默认行为（在控制台显示错误）
        event.preventDefault()

        // 只有在非扩展错误时才显示通知
        if (!this.isExtensionError(event.reason)) {
            ElNotification({
                title: '操作失败',
                message: '请求处理失败，请稍后重试',
                type: 'error',
                duration: 3000
            })
        }
    }

    /**
     * 处理全局JavaScript错误
     */
    handleGlobalError(message, source, lineno, colno, error) {
        // 忽略浏览器扩展相关的错误
        if (this.isExtensionError(error) || this.isExtensionSource(source)) {
            return true
        }

        // 忽略ResizeObserver错误
        if (message && message.includes('ResizeObserver')) {
            return true
        }

        console.error('全局错误:', {
            message,
            source,
            lineno,
            colno,
            error
        })

        this.logError({
            type: 'Global Error',
            message,
            source,
            lineno,
            colno,
            error,
            timestamp: new Date().toISOString()
        })

        ElMessage.error('系统出现错误，请刷新页面')

        return true // 阻止默认错误处理
    }

    /**
     * 记录错误日志
     */
    logError(errorInfo) {
        this.errorLog.push(errorInfo)

        // 限制日志大小
        if (this.errorLog.length > this.maxLogSize) {
            this.errorLog.shift()
        }

        // 在开发环境下输出到控制台
        if (process.env.NODE_ENV === 'development') {
            console.group('错误日志')
            console.table(errorInfo)
            console.groupEnd()
        }

        // 可以在这里添加发送错误日志到服务器的逻辑
        // this.sendErrorToServer(errorInfo)
    }

    /**
     * 发送错误日志到服务器（可选）
     */
    // eslint-disable-next-line no-unused-vars
    sendErrorToServer(errorInfo) {
        // 实现发送错误日志到服务器的逻辑
        // 例如：
        // axios.post('/api/error-logs', errorInfo).catch(() => {
        //   // 静默失败，不影响用户体验
        // })
    }

    /**
     * 获取错误日志
     */
    getErrorLog() {
        return this.errorLog
    }

    /**
     * 清空错误日志
     */
    clearErrorLog() {
        this.errorLog = []
    }

    /**
     * 检测是否为浏览器扩展相关错误
     */
    isExtensionError(error) {
        if (!error) return false

        const errorString = error.toString().toLowerCase()
        const extensionKeywords = [
            'extension',
            'chrome-extension',
            'moz-extension',
            'safari-extension',
            'background.js',
            'content.js',
            'check_country',
            'failed to fetch',
            'yjs was already imported',  // 添加Yjs相关错误
            'constructor checks'
        ]

        return extensionKeywords.some(keyword => errorString.includes(keyword))
    }

    /**
     * 检测是否为浏览器扩展相关的源文件
     */
    isExtensionSource(source) {
        if (!source) return false

        const sourceString = source.toLowerCase()
        return sourceString.includes('extension') ||
            sourceString.includes('chrome-extension') ||
            sourceString.includes('moz-extension') ||
            sourceString.includes('safari-extension')
    }
}

export default new ErrorHandler()
