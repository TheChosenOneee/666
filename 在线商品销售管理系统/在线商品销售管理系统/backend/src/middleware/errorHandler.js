/**
 * 全局错误处理中间件
 */

// 自定义错误类
class AppError extends Error {
    constructor(message, statusCode = 500, details = null) {
        super(message)
        this.statusCode = statusCode
        this.details = details
        this.isOperational = true
        Error.captureStackTrace(this, this.constructor)
    }
}

// 错误处理中间件
const errorHandler = (err, req, res, next) => {
    // 设置默认值
    err.statusCode = err.statusCode || 500
    err.message = err.message || '服务器内部错误'

    // 记录错误日志
    logError(err, req)

    // Sequelize验证错误
    if (err.name === 'SequelizeValidationError') {
        const errors = err.errors.map(e => ({
            field: e.path,
            message: e.message
        }))
        return res.status(400).json({
            error: '数据验证失败',
            details: errors
        })
    }

    // Sequelize唯一约束错误
    if (err.name === 'SequelizeUniqueConstraintError') {
        const field = err.errors[0]?.path || '字段'
        return res.status(409).json({
            error: '数据重复',
            details: `${field}已存在`
        })
    }

    // Sequelize外键约束错误
    if (err.name === 'SequelizeForeignKeyConstraintError') {
        return res.status(400).json({
            error: '数据关联错误',
            details: '无法删除或修改，存在关联数据'
        })
    }

    // Sequelize数据库连接错误
    if (err.name === 'SequelizeConnectionError' || err.name === 'SequelizeConnectionRefusedError') {
        return res.status(503).json({
            error: '数据库连接失败',
            details: '服务暂时不可用，请稍后重试'
        })
    }

    // Sequelize超时错误
    if (err.name === 'SequelizeTimeoutError') {
        return res.status(504).json({
            error: '数据库查询超时',
            details: '请求处理时间过长，请稍后重试'
        })
    }

    // JWT错误
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            error: '无效的令牌',
            details: '请重新登录'
        })
    }

    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
            error: '令牌已过期',
            details: '请重新登录'
        })
    }

    // 文件上传错误
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
            error: '文件过大',
            details: '文件大小超过限制'
        })
    }

    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({
            error: '文件上传错误',
            details: '不支持的文件类型或字段名'
        })
    }

    // 自定义应用错误
    if (err.isOperational) {
        return res.status(err.statusCode).json({
            error: err.message,
            details: err.details
        })
    }

    // 默认错误响应
    const isDevelopment = process.env.NODE_ENV === 'development'
    res.status(err.statusCode).json({
        error: err.message,
        details: isDevelopment ? err.stack : '服务器内部错误',
        ...(isDevelopment && { stack: err.stack })
    })
}

// 404错误处理
const notFoundHandler = (req, res, next) => {
    const error = new AppError(`路径 ${req.originalUrl} 不存在`, 404)
    next(error)
}

// 异步错误包装器
const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next)
    }
}

// 错误日志记录
const logError = (err, req) => {
    const errorLog = {
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.originalUrl,
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('user-agent'),
        error: {
            name: err.name,
            message: err.message,
            statusCode: err.statusCode,
            stack: err.stack
        }
    }

    // 在开发环境下详细输出
    if (process.env.NODE_ENV === 'development') {
        console.error('=== 错误详情 ===')
        console.error('时间:', errorLog.timestamp)
        console.error('请求:', `${errorLog.method} ${errorLog.url}`)
        console.error('IP:', errorLog.ip)
        console.error('错误:', errorLog.error.message)
        console.error('堆栈:', errorLog.error.stack)
        console.error('================')
    } else {
        // 生产环境简化日志
        console.error(`[${errorLog.timestamp}] ${errorLog.method} ${errorLog.url} - ${errorLog.error.message}`)
    }

    // 可以在这里添加将错误日志写入文件或发送到日志服务的逻辑
    // 例如：writeErrorToFile(errorLog) 或 sendErrorToLogService(errorLog)
}

module.exports = {
    AppError,
    errorHandler,
    notFoundHandler,
    asyncHandler
}
