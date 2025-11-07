const express = require('express');
const bodyParser = require('body-parser');
const routes = require('./routes/index');
const cors = require('cors'); // 引入 cors 模块
const path = require('path'); // 添加 path 模块
require('./config/database');  // 添加数据库配置引用
const fileUpload = require('express-fileupload');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');
const logger = require('./utils/logger');

const app = express();
const PORT = process.env.PORT || 3000;

// 请求日志中间件
app.use(requestLogger);

// 使用 cors 中间件，允许来自 http://localhost:8080 的请求
app.use(cors({
    origin: 'http://localhost:8080'
}));

// 设置响应头
app.use((req, res, next) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    next();
});

// 解析 JSON 请求体
app.use(bodyParser.json({
    limit: '10mb',
    extended: true
}));

// 解析 URL 编码的请求体
app.use(bodyParser.urlencoded({
    extended: true,
    limit: '10mb'
}));

// 配置文件上传中间件
app.use(fileUpload({
    limits: { fileSize: 5 * 1024 * 1024 }, // 限制5MB
    abortOnLimit: true,
    responseOnLimit: '文件大小超过限制',
    createParentPath: true
}));

// 提供商品图片静态文件服务
app.use('/images/products', (req, res, next) => {
    console.log('请求商品图片:', req.url)
    next()
}, express.static(path.join(__dirname, '../../商品'), {
    setHeaders: (res, path) => {
        // 设置缓存控制
        res.set('Cache-Control', 'public, max-age=3600')
        // 设置正确的Content-Type
        if (path.endsWith('.png') || path.endsWith('.PNG')) {
            res.set('Content-Type', 'image/png')
        } else if (path.endsWith('.jpg') || path.endsWith('.jpeg') || path.endsWith('.JPG') || path.endsWith('.JPEG')) {
            res.set('Content-Type', 'image/jpeg')
        }
    }
}))

// 处理 favicon.ico 请求，避免 404 错误
app.get('/favicon.ico', (req, res) => {
    res.status(204).end(); // 返回 204 No Content
});

// 处理其他常见的浏览器请求，避免404错误
app.get('/robots.txt', (req, res) => {
    res.type('text/plain');
    res.send('User-agent: *\nDisallow:');
});

app.get('/manifest.json', (req, res) => {
    res.status(404).end();
});

// 修复路由的使用方式 - routes 是一个 Router 对象，不是函数
app.use('/api', routes);

// 404错误处理 - 必须在所有路由之后
app.use(notFoundHandler);

// 全局错误处理中间件 - 必须在最后
app.use(errorHandler);

// 处理未捕获的Promise拒绝
process.on('unhandledRejection', (reason, promise) => {
    logger.error('未处理的Promise拒绝', reason, {
        promise: promise.toString()
    });
});

// 处理未捕获的异常
process.on('uncaughtException', (error) => {
    logger.error('未捕获的异常', error);
    // 在生产环境中，应该优雅地关闭服务器
    if (process.env.NODE_ENV === 'production') {
        process.exit(1);
    }
});

app.listen(PORT, () => {
    logger.info(`服务器启动成功`, {
        port: PORT,
        env: process.env.NODE_ENV || 'development'
    });
    console.log(`Server is running on http://localhost:${PORT}`);
});