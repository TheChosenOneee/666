const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const StockLog = sequelize.define('StockLog', {
    变更ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
        field: '变更ID'
    },
    商品ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: '商品ID'
    },
    变更数量: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: '变更数量'
    },
    变更类型: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: '变更类型'
    },
    变更时间: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: sequelize.literal('GETDATE()'),
        field: '变更时间'
    },
    操作人: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: '操作人'
    },
    备注: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: '备注'
    }
}, {
    tableName: 'StockLog',
    timestamps: false,
    freezeTableName: true
});

module.exports = { StockLog };
