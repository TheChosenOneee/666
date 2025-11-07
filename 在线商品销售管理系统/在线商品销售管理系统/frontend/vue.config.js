const { defineConfig } = require('@vue/cli-service')
const webpack = require('webpack')

module.exports = defineConfig({
    transpileDependencies: true,

    // 配置webpack
    configureWebpack: {
        plugins: [
            new webpack.DefinePlugin({
                __VUE_OPTIONS_API__: true,
                __VUE_PROD_DEVTOOLS__: false,
                __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false
            })
        ]
    },

    // 开发服务器配置
    devServer: {
        port: 8080,
        host: 'localhost',
        hot: true,
        open: true,

        // 代理配置 - 将API请求转发到后端
        proxy: {
            '/api': {
                target: 'http://localhost:3000',
                changeOrigin: true,
                ws: true,
                pathRewrite: {
                    '^/api': '/api'
                }
            }
        },

        // WebSocket配置
        client: {
            webSocketURL: 'ws://localhost:8080/ws',
            overlay: {
                errors: (error) => {
                    // 过滤ResizeObserver错误
                    const ignoreErrors = [
                        'ResizeObserver loop',
                        'ResizeObserver loop completed with undelivered notifications'
                    ]
                    return !ignoreErrors.some(msg => error.message?.includes(msg))
                },
                warnings: false
            },
            progress: true,
            reconnect: 10
        },

        // 允许的主机
        allowedHosts: 'all'
    },

    // 生产环境配置
    productionSourceMap: false,

    // CSS配置
    css: {
        extract: true,
        sourceMap: false
    }
})
