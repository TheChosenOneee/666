const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ProductReview = sequelize.define('ProductReview', {
    评价ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: '评价ID'
    },
    商品ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: '商品ID'
    },
    客户ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: '客户ID'
    },
    订单ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: '订单ID'
    },
    评分: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            min: 1,
            max: 5
        },
        field: '评分'
    },
    评价内容: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: '评价内容'
    },
    评价时间: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: sequelize.literal('GETDATE()'),
        field: '评价时间'
    }
}, {
    tableName: 'ProductReview',
    timestamps: false,
    underscored: false,
    freezeTableName: true
});

module.exports = { ProductReview };
