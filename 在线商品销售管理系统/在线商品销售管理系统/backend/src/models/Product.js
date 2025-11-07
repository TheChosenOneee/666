const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Product = sequelize.define('Product', {
    商品ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: '商品ID'
    },
    名称: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: '名称'
    },
    分类: {
        type: DataTypes.STRING(50),
        allowNull: true,
        field: '分类'
    },
    品牌: {
        type: DataTypes.STRING(50),
        allowNull: true,
        field: '品牌'
    },
    售价: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        field: '售价'
    },
    库存量: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: '库存量'
    },
    条形码: {
        type: DataTypes.STRING(50),
        allowNull: true,
        field: '条形码'
    },
    状态: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: '在售',
        field: '状态'
    },
    上市日期: {
        type: DataTypes.DATEONLY,
        allowNull: true,
        field: '上市日期'
    }
}, {
    tableName: 'Product',
    timestamps: false,
    freezeTableName: true
});

module.exports = { Product };
