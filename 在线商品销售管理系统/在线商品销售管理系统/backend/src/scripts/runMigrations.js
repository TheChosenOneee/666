/**
 * 数据库迁移执行脚本
 * 用于执行购物车和系统增强功能的数据库迁移
 */

const sequelize = require('../config/database');
const fs = require('fs');
const path = require('path');

const migrationsDir = path.join(__dirname, 'migrations');

// 迁移文件列表（按执行顺序）
const migrationFiles = [
    '001_create_shopping_cart.sql',
    '002_create_product_review.sql',
    '003_alter_sales_order.sql',
    '004_alter_product.sql',
    '005_create_views.sql',
    '006_data_initialization.sql'
];

/**
 * 执行单个SQL文件
 */
async function executeSqlFile(filename) {
    const filePath = path.join(migrationsDir, filename);

    if (!fs.existsSync(filePath)) {
        console.error(`❌ 文件不存在: ${filename}`);
        return false;
    }

    try {
        console.log(`\n执行迁移: ${filename}`);
        console.log('----------------------------------------');

        const sql = fs.readFileSync(filePath, 'utf8');

        // 分割SQL语句（按GO分隔）
        const statements = sql
            .split(/\nGO\n/gi)
            .map(s => s.trim())
            .filter(s => s.length > 0 && !s.startsWith('--'));

        for (const statement of statements) {
            if (statement.trim()) {
                await sequelize.query(statement);
            }
        }

        console.log(`✓ ${filename} 执行成功`);
        return true;
    } catch (error) {
        console.error(`❌ ${filename} 执行失败:`, error.message);
        return false;
    }
}

/**
 * 执行所有迁移
 */
async function runAllMigrations() {
    console.log('========================================');
    console.log('开始执行数据库迁移');
    console.log('========================================');

    let successCount = 0;
    let failCount = 0;

    for (const file of migrationFiles) {
        const success = await executeSqlFile(file);
        if (success) {
            successCount++;
        } else {
            failCount++;
        }
    }

    console.log('\n========================================');
    console.log('数据库迁移完成');
    console.log(`成功: ${successCount} 个`);
    console.log(`失败: ${failCount} 个`);
    console.log('========================================');

    return failCount === 0;
}

/**
 * 主函数
 */
async function main() {
    try {
        // 测试数据库连接
        await sequelize.authenticate();
        console.log('✓ 数据库连接成功\n');

        // 执行迁移
        const success = await runAllMigrations();

        // 关闭连接
        await sequelize.close();

        process.exit(success ? 0 : 1);
    } catch (error) {
        console.error('❌ 迁移过程出错:', error);
        await sequelize.close();
        process.exit(1);
    }
}

// 如果直接运行此脚本
if (require.main === module) {
    main();
}

module.exports = { runAllMigrations, executeSqlFile };
