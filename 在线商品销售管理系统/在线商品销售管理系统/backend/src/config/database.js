const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize({
    dialect: 'mssql',
    host: 'LENOVO',
    database: 'SportingGoodsDB',
    username: 'sa',
    password: '123456',
    timezone: '+08:00', // 设置为中国时区
    dialectOptions: {
        options: {
            encrypt: true,
            trustServerCertificate: true,
            enableArithAbort: true,
            requestTimeout: 30000,
            useUTC: false // 不使用UTC时间
        }
    },
    define: {
        timestamps: false,
        freezeTableName: true
    },
    pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
    },
    logging: false
});

// 测试数据库连接
const testConnection = async () => {
    try {
        await sequelize.authenticate();
        console.log('数据库连接成功。');
    } catch (error) {
        console.error('无法连接到数据库:', error);
    }
};

testConnection();

module.exports = sequelize;
