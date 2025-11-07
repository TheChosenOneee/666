const logger = require('../utils/logger')

/**
 * HTTP请求日志中间件
 */
const requestLogger = (req, res, next) => {
    const startTime = Date.now()

    // 记录请求开始
    logger.debug(`开始处理请求: ${req.method} ${req.originalUrl}`, {
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('user-agent')
    })

    // 监听响应完成
    res.on('finish', () => {
        const duration = Date.now() - startTime
        logger.http(req, res, duration)
    })

    next()
}

module.exports = requestLogger
