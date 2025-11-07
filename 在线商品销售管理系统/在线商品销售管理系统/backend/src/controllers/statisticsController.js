const database = require('../config/database');
const { Product } = require('../models/Product');
const { SalesOrder } = require('../models/SalesOrder');
const { OrderDetail } = require('../models/OrderDetail');
const Customer = require('../models/Customer');
const { Op } = require('sequelize');

// 设置模型关联（避免重复定义）
if (!SalesOrder.associations.OrderDetails) {
    SalesOrder.hasMany(OrderDetail, { foreignKey: '订单ID', as: 'OrderDetails' });
}
if (!OrderDetail.associations.Product) {
    OrderDetail.belongsTo(Product, { foreignKey: '商品ID', as: 'Product' });
}

const statisticsController = {
    // 获取仪表盘数据
    async getDashboard(req, res) {
        try {
            console.log('获取仪表盘数据...');

            // 获取今日日期范围（本地时间）
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);

            // 格式化日期为SQL Server兼容格式（使用本地时间）
            const formatLocalDate = (date) => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                const hours = String(date.getHours()).padStart(2, '0');
                const minutes = String(date.getMinutes()).padStart(2, '0');
                const seconds = String(date.getSeconds()).padStart(2, '0');
                return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
            };

            const todayStr = formatLocalDate(today);
            const tomorrowStr = formatLocalDate(tomorrow);

            console.log('今日时间范围:', todayStr, '到', tomorrowStr);

            // 使用原生SQL查询避免关联问题

            // 1. 获取今日订单数
            const todayOrdersResult = await database.query(
                `SELECT COUNT(*) as count FROM SalesOrder WHERE 下单时间 >= :today AND 下单时间 < :tomorrow`,
                {
                    replacements: { today: todayStr, tomorrow: tomorrowStr },
                    type: database.QueryTypes.SELECT
                }
            );
            const todayOrders = todayOrdersResult[0].count;

            // 2. 获取今日销售额
            const todaySalesResult = await database.query(
                `SELECT COALESCE(SUM(od.数量 * od.成交价), 0) as totalSales 
                 FROM SalesOrder so 
                 JOIN OrderDetail od ON so.订单ID = od.订单ID 
                 WHERE so.下单时间 >= :today AND so.下单时间 < :tomorrow`,
                {
                    replacements: { today: todayStr, tomorrow: tomorrowStr },
                    type: database.QueryTypes.SELECT
                }
            );
            const todaySales = parseFloat(todaySalesResult[0].totalSales || 0);

            // 3. 获取客户总数
            const customersResult = await database.query(
                `SELECT COUNT(*) as count FROM Customer`,
                { type: database.QueryTypes.SELECT }
            );
            const totalCustomers = customersResult[0].count;

            // 4. 获取低库存商品数（库存量 <= 10）
            const lowStockResult = await database.query(
                `SELECT COUNT(*) as count FROM Product WHERE 库存量 <= 10 AND 状态 = N'在售'`,
                { type: database.QueryTypes.SELECT }
            );
            const lowStockProducts = lowStockResult[0].count;

            // 5. 获取已付款订单数(等待发货)
            const pendingOrdersResult = await database.query(
                `SELECT COUNT(*) as count FROM SalesOrder WHERE 订单状态 = N'已付款'`,
                { type: database.QueryTypes.SELECT }
            );
            const pendingOrders = pendingOrdersResult[0].count;

            // 6. 获取低库存商品列表
            const lowStockProductsList = await database.query(
                `SELECT 商品ID, 名称, 库存量, 状态 FROM Product WHERE 库存量 <= 10 AND 状态 = N'在售' ORDER BY 库存量 ASC`,
                { type: database.QueryTypes.SELECT }
            );

            res.json({
                message: '获取仪表盘数据成功',
                data: {
                    今日销售额: todaySales.toFixed(2),
                    今日订单数: todayOrders,
                    总客户数: totalCustomers,
                    低库存商品数: lowStockProducts,
                    待发货订单数: pendingOrders,
                    低库存商品列表: lowStockProductsList
                }
            });
        } catch (error) {
            console.error('获取仪表盘数据失败:', error);
            res.status(500).json({
                message: '获取仪表盘数据失败',
                error: error.message
            });
        }
    },

    // 获取销售趋势
    async getSalesTrend(req, res) {
        try {
            const { startDate, endDate } = req.query;
            console.log('获取销售趋势:', { startDate, endDate });

            if (!startDate || !endDate) {
                return res.status(400).json({
                    message: '请提供开始日期和结束日期'
                });
            }

            // 使用原生SQL查询销售趋势
            const trendData = await database.query(
                `SELECT 
                    CAST(so.下单时间 AS DATE) as 日期,
                    COUNT(so.订单ID) as 订单数,
                    COALESCE(SUM(od.数量 * od.成交价), 0) as 销售额
                 FROM SalesOrder so
                 LEFT JOIN OrderDetail od ON so.订单ID = od.订单ID
                 WHERE so.下单时间 >= :startDate AND so.下单时间 <= :endDate
                 GROUP BY CAST(so.下单时间 AS DATE)
                 ORDER BY CAST(so.下单时间 AS DATE) ASC`,
                {
                    replacements: {
                        startDate: startDate + ' 00:00:00',
                        endDate: endDate + ' 23:59:59'
                    },
                    type: database.QueryTypes.SELECT
                }
            );

            // 格式化数据
            const formattedData = trendData.map(item => {
                // 处理日期对象
                let dateStr;
                if (item.日期 instanceof Date) {
                    dateStr = item.日期.toISOString().split('T')[0];
                } else if (typeof item.日期 === 'string') {
                    dateStr = item.日期.split('T')[0];
                } else {
                    dateStr = String(item.日期);
                }

                return {
                    日期: dateStr,
                    订单数: parseInt(item.订单数),
                    销售额: parseFloat(item.销售额).toFixed(2)
                };
            });

            res.json({
                message: '获取销售趋势成功',
                data: formattedData
            });
        } catch (error) {
            console.error('获取销售趋势失败:', error);
            res.status(500).json({
                message: '获取销售趋势失败',
                error: error.message
            });
        }
    },

    // 获取商品销量排行
    async getTopProducts(req, res) {
        try {
            const { limit = 10 } = req.query;
            const limitNum = parseInt(limit);
            console.log('获取商品销量排行, limit:', limitNum);

            // 验证limit参数
            if (isNaN(limitNum) || limitNum <= 0 || limitNum > 100) {
                return res.status(400).json({
                    message: '无效的limit参数',
                    error: 'limit必须是1-100之间的数字'
                });
            }

            // 使用原生SQL查询商品销量排行
            // SQL Server的TOP不支持参数，需要直接拼接（已验证limitNum是安全的整数）
            const topProducts = await database.query(
                `SELECT TOP ${limitNum}
                    p.商品ID,
                    p.名称,
                    p.品牌,
                    CAST(SUM(od.数量) as INT) as 销量,
                    CAST(SUM(od.数量 * od.成交价) as DECIMAL(10,2)) as 销售额
                 FROM Product p
                 INNER JOIN OrderDetail od ON p.商品ID = od.商品ID
                 GROUP BY p.商品ID, p.名称, p.品牌
                 ORDER BY SUM(od.数量) DESC`,
                {
                    type: database.QueryTypes.SELECT
                }
            );

            console.log('查询到的商品数量:', topProducts.length);

            // 格式化数据
            const formattedData = topProducts.map(item => ({
                商品ID: item.商品ID,
                名称: item.名称,
                品牌: item.品牌,
                销量: parseInt(item.销量),
                销售额: parseFloat(item.销售额).toFixed(2)
            }));

            res.json({
                message: '获取商品销量排行成功',
                data: formattedData
            });
        } catch (error) {
            console.error('获取商品销量排行失败:', error);
            console.error('错误详情:', error.stack);
            res.status(500).json({
                message: '获取商品销量排行失败',
                error: error.message,
                stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    }
};

module.exports = statisticsController;
