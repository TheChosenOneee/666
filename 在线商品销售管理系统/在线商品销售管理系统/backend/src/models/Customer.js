const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Customer = sequelize.define('Customer', {
    客户ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: '客户ID'
    },
    姓名: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: '姓名'
    },
    联系电话: {
        type: DataTypes.STRING(20),
        field: '联系电话'
    },
    电子邮箱: {
        type: DataTypes.STRING(100),
        unique: true,
        field: '电子邮箱'
    },
    地址: {
        type: DataTypes.STRING(255),
        field: '地址'
    },
    会员等级: {
        type: DataTypes.STRING(20),
        defaultValue: '普通',
        field: '会员等级'
    }
}, {
    tableName: 'Customer',
    timestamps: false,
    underscored: false,
    freezeTableName: true
});

module.exports = Customer;