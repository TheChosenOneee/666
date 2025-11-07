const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const SalesOrder = sequelize.define('SalesOrder', {
    订单ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: '订单ID'
    },
    客户ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: '客户ID'
    },
    下单时间: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: '下单时间'
    },
    支付方式: {
        type: DataTypes.STRING(30),
        field: '支付方式'
    },
    订单状态: {
        type: DataTypes.STRING(20),
        defaultValue: '待处理',
        field: '订单状态'
    },
    配送地址: {
        type: DataTypes.STRING(255),
        field: '配送地址'
    },
    备注: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: '备注'
    }
}, {
    tableName: 'SalesOrder',
    timestamps: false,
    freezeTableName: true
});

module.exports = { SalesOrder };
