const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const OrderDetail = sequelize.define('OrderDetail', {
    明细ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: '明细ID'
    },
    订单ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: '订单ID',
        references: {
            model: 'SalesOrder',
            key: '订单ID'
        }
    },
    商品ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: '商品ID',
        references: {
            model: 'Product',
            key: '商品ID'
        }
    },
    数量: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: '数量'
    },
    成交价: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        field: '成交价'
    }
}, {
    tableName: 'OrderDetail',
    timestamps: false,
    freezeTableName: true
});

module.exports = { OrderDetail };
