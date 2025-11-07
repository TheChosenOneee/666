const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const UserAccount = sequelize.define('UserAccount', {
    用户ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true, // 保留自增标记
        field: '用户ID'  // 显式指定字段名
    },
    用户名: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
        field: '用户名'  // 显式指定字段名
    },
    密码: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: '密码'  // 显式指定字段名
    },
    电子邮箱: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        field: '电子邮箱'  // 显式指定字段名
    },
    身份: {
        type: DataTypes.STRING(10),
        allowNull: false,
        field: '身份'  // 显式指定字段名
    }
}, {
    tableName: 'UserAccount', // 这里是英文表名
    timestamps: false,
    // 启用原始属性名称
    underscored: false,
    // 不要自动将列名变成驼峰格式
    freezeTableName: true,
    // 配置SQLServer特有选项
    dialectOptions: {
        options: {
            useUTC: false,
            dateFirst: 1
        }
    }
});

module.exports = UserAccount;