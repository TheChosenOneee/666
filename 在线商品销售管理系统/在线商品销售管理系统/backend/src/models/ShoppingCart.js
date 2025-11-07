const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ShoppingCart = sequelize.define('ShoppingCart', {
    客户ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,  // 复合主键的一部分
        allowNull: false,
        field: '客户ID'
    },
    商品ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,  // 复合主键的一部分
        allowNull: false,
        field: '商品ID'
    },
    数量: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
        field: '数量'
    },
    添加时间: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: sequelize.literal('GETDATE()'),
        field: '添加时间'
    },
    更新时间: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: sequelize.literal('GETDATE()'),
        field: '更新时间'
    }
}, {
    tableName: 'ShoppingCart',
    timestamps: false,
    freezeTableName: true
});

module.exports = { ShoppingCart };
