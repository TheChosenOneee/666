const fs = require('fs')
const path = require('path')

/**
 * 简单的日志工具类
 */
class Logger {
    constructor() {
        this.logDir = path.join(__dirname, '../../logs')
        this.ensureLogDirectory()
    }

    /**
     * 确保日志目录存在
     */
    ensureLogDirectory() {
        if (!fs.existsSync(this.logDir)) {
            fs.mkdirSync(this.logDir, { recursive: true })
        }
    }

    /**
     * 格式化日志消息
     */
    formatMessage(level, message, meta = {}) {
        const timestamp = new Date().toISOString()
        const metaStr = Object.keys(meta).length > 0 ? JSON.stringify(meta) : ''
        return `[${timestamp}] [${level}] ${message} ${metaStr}\n`
    }

    /**
     * 写入日志文件
     */
    writeToFile(filename, message) {
        const filePath = path.join(this.logDir, filename)
        fs.appendFileSync(filePath, message, 'utf8')
    }

    /**
     * 获取当前日期的日志文件名
     */
    getLogFileName(type) {
        const date = new Date().toISOString().split('T')[0]
        return `${type}-${date}.log`
    }

    /**
     * 信息日志
     */
    info(message, meta = {}) {
        const formattedMessage = this.formatMessage('INFO', message, meta)
        console.log(formattedMessage.trim())

        if (process.env.NODE_ENV === 'production') {
            this.writeToFile(this.getLogFileName('info'), formattedMessage)
        }
    }

    /**
     * 警告日志
     */
    warn(message, meta = {}) {
        const formattedMessage = this.formatMessage('WARN', message, meta)
        console.warn(formattedMessage.trim())

        if (process.env.NODE_ENV === 'production') {
            this.writeToFile(this.getLogFileName('warn'), formattedMessage)
        }
    }

    /**
     * 错误日志
     */
    error(message, error = null, meta = {}) {
        const errorMeta = {
            ...meta,
            ...(error && {
                errorName: error.name,
                errorMessage: error.message,
                errorStack: error.stack
            })
        }

        const formattedMessage = this.formatMessage('ERROR', message, errorMeta)
        console.error(formattedMessage.trim())

        // 错误日志始终写入文件
        this.writeToFile(this.getLogFileName('error'), formattedMessage)
    }

    /**
     * 调试日志（仅开发环境）
     */
    debug(message, meta = {}) {
        if (process.env.NODE_ENV === 'development') {
            const formattedMessage = this.formatMessage('DEBUG', message, meta)
            console.debug(formattedMessage.trim())
        }
    }

    /**
     * HTTP请求日志
     */
    http(req, res, duration) {
        const message = `${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`
        const meta = {
            ip: req.ip || req.connection.remoteAddress,
            userAgent: req.get('user-agent')
        }

        this.info(message, meta)
    }

    /**
     * 清理旧日志文件（保留最近N天）
     */
    cleanOldLogs(daysToKeep = 30) {
        try {
            const files = fs.readdirSync(this.logDir)
            const now = Date.now()
            const maxAge = daysToKeep * 24 * 60 * 60 * 1000

            files.forEach(file => {
                const filePath = path.join(this.logDir, file)
                const stats = fs.statSync(filePath)
                const age = now - stats.mtime.getTime()

                if (age > maxAge) {
                    fs.unlinkSync(filePath)
                    console.log(`已删除旧日志文件: ${file}`)
                }
            })
        } catch (error) {
            console.error('清理日志文件失败:', error)
        }
    }
}

module.exports = new Logger()
