const { SalesOrder } = require('./SalesOrder');
const Customer = require('./Customer');
const { OrderDetail } = require('./OrderDetail');
const { Product } = require('./Product');

// 设置模型关联
function setupAssociations() {
    // SalesOrder 和 Customer 的关联
    SalesOrder.belongsTo(Customer, {
        foreignKey: '客户ID',
        as: 'Customer'
    });

    Customer.hasMany(SalesOrder, {
        foreignKey: '客户ID',
        as: 'Orders'
    });

    // SalesOrder 和 OrderDetail 的关联
    SalesOrder.hasMany(OrderDetail, {
        foreignKey: '订单ID',
        as: 'OrderDetails'
    });

    OrderDetail.belongsTo(SalesOrder, {
        foreignKey: '订单ID',
        as: 'Order'
    });

    // OrderDetail 和 Product 的关联
    OrderDetail.belongsTo(Product, {
        foreignKey: '商品ID',
        as: 'Product'
    });

    Product.hasMany(OrderDetail, {
        foreignKey: '商品ID',
        as: 'OrderDetails'
    });

    console.log('✅ 模型关联配置完成');
}

module.exports = { setupAssociations };