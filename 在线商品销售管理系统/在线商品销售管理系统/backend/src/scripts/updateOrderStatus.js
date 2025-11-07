// 更新所有"待处理"订单状态为"已付款"
const sequelize = require('../config/database');

async function updateOrderStatus() {
    try {
        console.log('开始更新订单状态...');

        // 更新所有"待处理"状态的订单为"已付款"
        const result = await sequelize.query(
            `UPDATE SalesOrder SET 订单状态 = N'已付款' WHERE 订单状态 = N'待处理'`,
            { type: sequelize.QueryTypes.UPDATE }
        );

        console.log('订单状态更新完成！');
        console.log('更新结果:', result);

        // 查询更新后的统计
        const [stats] = await sequelize.query(
            `SELECT 订单状态, COUNT(*) as 数量 FROM SalesOrder GROUP BY 订单状态`,
            { type: sequelize.QueryTypes.SELECT }
        );

        console.log('\n当前订单状态统计:');
        const allStats = await sequelize.query(
            `SELECT 订单状态, COUNT(*) as 数量 FROM SalesOrder GROUP BY 订单状态`,
            { type: sequelize.QueryTypes.SELECT }
        );
        console.table(allStats);

        process.exit(0);
    } catch (error) {
        console.error('更新订单状态失败:', error);
        process.exit(1);
    }
}

updateOrderStatus();
