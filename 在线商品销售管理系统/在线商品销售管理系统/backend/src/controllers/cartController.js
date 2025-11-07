const { ShoppingCart } = require('../models/ShoppingCart');
const { Product } = require('../models/Product');
const Customer = require('../models/Customer');
const { SalesOrder } = require('../models/SalesOrder');
const { OrderDetail } = require('../models/OrderDetail');
const { StockLog } = require('../models/StockLog');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

// 设置模型关联（只设置一次，避免重复定义）
if (!ShoppingCart.associations.Customer) {
    ShoppingCart.belongsTo(Customer, { foreignKey: '客户ID', as: 'Customer' });
}
if (!ShoppingCart.associations.Product) {
    ShoppingCart.belongsTo(Product, { foreignKey: '商品ID', as: 'Product' });
}
if (!Customer.associations.ShoppingCarts) {
    Customer.hasMany(ShoppingCart, { foreignKey: '客户ID', as: 'ShoppingCarts' });
}
if (!Product.associations.ShoppingCarts) {
    Product.hasMany(ShoppingCart, { foreignKey: '商品ID', as: 'ShoppingCarts' });
}

// 订单相关关联（如果还没定义）
if (!Customer.associations.SalesOrders) {
    Customer.hasMany(SalesOrder, { foreignKey: '客户ID', as: 'SalesOrders' });
}
if (!SalesOrder.associations.Customer) {
    SalesOrder.belongsTo(Customer, { foreignKey: '客户ID', as: 'Customer' });
}
if (!SalesOrder.associations.OrderDetails) {
    SalesOrder.hasMany(OrderDetail, { foreignKey: '订单ID', as: 'OrderDetails', sourceKey: '订单ID' });
}
if (!OrderDetail.associations.SalesOrder) {
    OrderDetail.belongsTo(SalesOrder, { foreignKey: '订单ID', as: 'SalesOrder', targetKey: '订单ID' });
}
if (!Product.associations.OrderDetails) {
    Product.hasMany(OrderDetail, { foreignKey: '商品ID', as: 'OrderDetails', sourceKey: '商品ID' });
}
if (!OrderDetail.associations.Product) {
    OrderDetail.belongsTo(Product, { foreignKey: '商品ID', as: 'Product', targetKey: '商品ID' });
}
if (!Product.associations.StockLogs) {
    Product.hasMany(StockLog, { foreignKey: '商品ID', as: 'StockLogs' });
}
if (!StockLog.associations.Product) {
    StockLog.belongsTo(Product, { foreignKey: '商品ID', as: 'Product' });
}

class CartController {
    // 获取购物车列表
    async getCart(req, res) {
        try {
            const { customerId } = req.query;

            if (!customerId) {
                return res.status(400).json({
                    error: '获取购物车失败',
                    details: '缺少客户ID'
                });
            }

            const cartItems = await ShoppingCart.findAll({
                where: { 客户ID: customerId },
                include: [{
                    model: Product,
                    as: 'Product',
                    attributes: ['商品ID', '名称', '售价', '库存量', '条形码', '状态']
                }],
                order: [['添加时间', 'DESC']]
            });

            // 计算总金额和处理数据
            let totalAmount = 0;
            const processedItems = cartItems.map(item => {
                const itemData = item.toJSON();
                const subtotal = itemData.数量 * itemData.Product.售价;
                totalAmount += subtotal;

                return {
                    购物车ID: itemData.购物车ID,
                    商品ID: itemData.商品ID,
                    商品名称: itemData.Product.名称,
                    商品图片: `${itemData.商品ID}.png`,
                    售价: itemData.Product.售价,
                    数量: itemData.数量,
                    库存量: itemData.Product.库存量,
                    小计: subtotal,
                    状态: itemData.Product.状态
                };
            });

            res.status(200).json({
                message: '获取购物车成功',
                data: processedItems,
                总金额: totalAmount
            });
        } catch (error) {
            console.error('获取购物车失败:', error);
            res.status(500).json({
                error: '获取购物车失败',
                details: error.message
            });
        }
    }

    // 添加商品到购物车
    async addToCart(req, res) {
        try {
            const { customerId, productId, quantity = 1 } = req.body;

            if (!customerId || !productId) {
                return res.status(400).json({
                    error: '添加失败',
                    details: '缺少必要参数'
                });
            }

            if (quantity <= 0) {
                return res.status(400).json({
                    error: '添加失败',
                    details: '数量必须大于0'
                });
            }

            // 验证商品是否存在
            const product = await Product.findByPk(productId);
            if (!product) {
                return res.status(404).json({
                    error: '添加失败',
                    details: '商品不存在'
                });
            }

            // 验证库存
            if (product.库存量 < quantity) {
                return res.status(400).json({
                    error: '添加失败',
                    details: `商品库存不足，当前库存：${product.库存量}`
                });
            }

            // 检查购物车中是否已有该商品
            const existingItem = await ShoppingCart.findOne({
                where: {
                    客户ID: customerId,
                    商品ID: productId
                }
            });

            let cartItem;
            if (existingItem) {
                // 更新数量
                const newQuantity = existingItem.数量 + quantity;

                // 再次验证库存
                if (product.库存量 < newQuantity) {
                    return res.status(400).json({
                        error: '添加失败',
                        details: `商品库存不足，当前库存：${product.库存量}，购物车已有：${existingItem.数量}`
                    });
                }

                await existingItem.update({
                    数量: newQuantity,
                    更新时间: sequelize.literal('GETDATE()')
                });
                cartItem = existingItem;
            } else {
                // 创建新记录
                cartItem = await ShoppingCart.create({
                    客户ID: customerId,
                    商品ID: productId,
                    数量: quantity
                });
            }

            // 获取完整的购物车项信息
            const completeItem = await ShoppingCart.findByPk(cartItem.购物车ID, {
                include: [{
                    model: Product,
                    attributes: ['商品ID', '名称', '售价', '库存量']
                }]
            });

            res.status(201).json({
                message: '添加成功',
                data: completeItem
            });
        } catch (error) {
            console.error('添加到购物车失败:', error);
            res.status(500).json({
                error: '添加失败',
                details: error.message
            });
        }
    }

    // 更新购物车商品数量
    async updateCartItem(req, res) {
        try {
            const { customerId, productId } = req.query;
            const { quantity } = req.body;

            if (!customerId || !productId) {
                return res.status(400).json({
                    error: '更新失败',
                    details: '缺少必要参数：customerId 和 productId'
                });
            }

            if (!quantity || quantity <= 0) {
                return res.status(400).json({
                    error: '更新失败',
                    details: '数量必须大于0'
                });
            }

            const cartItem = await ShoppingCart.findOne({
                where: {
                    客户ID: customerId,
                    商品ID: productId
                },
                include: [{
                    model: Product,
                    attributes: ['商品ID', '名称', '库存量']
                }]
            });

            if (!cartItem) {
                return res.status(404).json({
                    error: '更新失败',
                    details: '购物车项不存在'
                });
            }

            // 验证库存
            if (cartItem.Product.库存量 < quantity) {
                return res.status(400).json({
                    error: '更新失败',
                    details: `商品库存不足，当前库存：${cartItem.Product.库存量}`
                });
            }

            await cartItem.update({
                数量: quantity,
                更新时间: sequelize.literal('GETDATE()')
            });

            // 获取更新后的完整信息
            const updatedItem = await ShoppingCart.findOne({
                where: {
                    客户ID: customerId,
                    商品ID: productId
                },
                include: [{
                    model: Product,
                    attributes: ['商品ID', '名称', '售价', '库存量']
                }]
            });

            res.status(200).json({
                message: '更新成功',
                data: updatedItem
            });
        } catch (error) {
            console.error('更新购物车失败:', error);
            res.status(500).json({
                error: '更新失败',
                details: error.message
            });
        }
    }

    // 删除购物车商品
    async deleteCartItem(req, res) {
        try {
            const { customerId, productId } = req.query;

            if (!customerId || !productId) {
                return res.status(400).json({
                    error: '删除失败',
                    details: '缺少必要参数：customerId 和 productId'
                });
            }

            const cartItem = await ShoppingCart.findOne({
                where: {
                    客户ID: customerId,
                    商品ID: productId
                }
            });

            if (!cartItem) {
                return res.status(404).json({
                    error: '删除失败',
                    details: '购物车项不存在'
                });
            }

            await cartItem.destroy();

            res.status(200).json({
                message: '删除成功',
                customerId,
                productId
            });
        } catch (error) {
            console.error('删除购物车项失败:', error);
            res.status(500).json({
                error: '删除失败',
                details: error.message
            });
        }
    }

    // 清空购物车
    async clearCart(req, res) {
        try {
            const { customerId } = req.query;

            if (!customerId) {
                return res.status(400).json({
                    error: '清空失败',
                    details: '缺少客户ID'
                });
            }

            const deletedCount = await ShoppingCart.destroy({
                where: { 客户ID: customerId }
            });

            res.status(200).json({
                message: '购物车已清空',
                deletedCount
            });
        } catch (error) {
            console.error('清空购物车失败:', error);
            res.status(500).json({
                error: '清空失败',
                details: error.message
            });
        }
    }

    // 购物车结算
    async checkout(req, res) {
        let transaction;
        try {
            console.log('===== 开始购物车结算 =====');
            console.log('请求体:', JSON.stringify(req.body, null, 2));

            const { customerId, paymentMethod, remarks, shippingAddress, contactPhone, receiverName } = req.body;

            // 验证必要参数
            if (!customerId) {
                return res.status(400).json({
                    error: '结算失败',
                    details: '缺少客户ID'
                });
            }

            // 验证客户是否存在
            const customer = await Customer.findByPk(customerId);
            if (!customer) {
                return res.status(400).json({
                    error: '结算失败',
                    details: '客户不存在'
                });
            }

            // 获取购物车商品
            const cartItems = await ShoppingCart.findAll({
                where: { 客户ID: customerId },
                include: [{
                    model: Product,
                    as: 'Product',
                    attributes: ['商品ID', '名称', '售价', '库存量', '状态']
                }]
            });

            // 验证购物车非空
            if (!cartItems || cartItems.length === 0) {
                return res.status(400).json({
                    error: '结算失败',
                    details: '购物车为空'
                });
            }

            console.log(`购物车中有 ${cartItems.length} 个商品`);

            // 开启事务
            transaction = await sequelize.transaction();
            console.log('事务创建成功');

            try {
                // 验证所有商品库存并锁定商品记录
                for (const item of cartItems) {
                    const product = await Product.findByPk(item.商品ID, {
                        lock: transaction.LOCK.UPDATE,
                        transaction
                    });

                    if (!product) {
                        throw new Error(`商品ID ${item.商品ID} 不存在`);
                    }

                    if (product.库存量 < item.数量) {
                        throw new Error(`商品 ${product.名称} 库存不足，当前库存：${product.库存量}，需要：${item.数量}`);
                    }

                    if (product.状态 !== '在售') {
                        throw new Error(`商品 ${product.名称} 已下架，无法购买`);
                    }
                }

                console.log('库存验证通过');

                // 创建订单主表记录（注意：数据库中没有收货人和联系电话字段）
                // 订单创建时就已付款
                const order = await SalesOrder.create({
                    客户ID: customerId,
                    支付方式: paymentMethod || '现金',
                    订单状态: '已付款',  // 订单创建时就已付款
                    备注: remarks || '',
                    配送地址: shippingAddress || customer.地址 || ''
                }, {
                    transaction,
                    fields: ['客户ID', '支付方式', '订单状态', '备注', '配送地址']
                });

                console.log('订单主表记录创建成功:', order.订单ID);

                if (!order || !order.订单ID) {
                    throw new Error('订单创建失败：未能获取订单ID');
                }

                // 创建订单明细并扣减库存
                let totalOrderAmount = 0;

                for (const item of cartItems) {
                    const product = await Product.findByPk(item.商品ID, { transaction });

                    // 创建订单明细
                    const orderDetail = await OrderDetail.create({
                        订单ID: order.订单ID,
                        商品ID: item.商品ID,
                        数量: item.数量,
                        成交价: product.售价
                    }, {
                        transaction,
                        fields: ['订单ID', '商品ID', '数量', '成交价']
                    });

                    console.log('订单明细创建成功:', orderDetail.明细ID);

                    // 计算小计
                    const subtotal = item.数量 * product.售价;
                    totalOrderAmount += subtotal;

                    // 扣减库存
                    const newStock = product.库存量 - item.数量;
                    const updateData = {
                        库存量: newStock
                    };

                    // 如果库存降为0，自动下架
                    if (newStock === 0 && product.库存量 > 0) {
                        updateData.状态 = '下架';
                    }

                    await product.update(updateData, { transaction });
                    console.log(`商品 ${product.名称} 库存更新: ${product.库存量} -> ${newStock}`);

                    // 记录库存日志（变更类型必须是：库存调整、销售出库、采购入库）
                    await StockLog.create({
                        商品ID: item.商品ID,
                        变更数量: -item.数量,
                        变更类型: '销售出库',  // 使用允许的值
                        备注: `订单ID: ${order.订单ID}, 客户: ${customer.姓名}`,
                        操作人: customer.姓名
                    }, {
                        transaction,
                        fields: ['商品ID', '变更数量', '变更类型', '备注', '操作人']
                    });

                    console.log('库存日志记录成功');
                }

                // 注意：数据库中没有订单金额字段，订单金额将在查询时动态计算
                console.log('订单总金额:', totalOrderAmount);

                // 清空购物车
                await ShoppingCart.destroy({
                    where: { 客户ID: customerId },
                    transaction
                });
                console.log('购物车已清空');

                // 提交事务
                await transaction.commit();
                console.log('事务提交成功');

                // 获取完整的订单信息（关联已在 index.js 中定义）
                const completeOrder = await SalesOrder.findByPk(order.订单ID, {
                    include: [
                        {
                            model: Customer,
                            as: 'Customer',
                            attributes: ['客户ID', '姓名', '联系电话']
                        },
                        {
                            model: OrderDetail,
                            as: 'OrderDetails',
                            attributes: ['明细ID', '商品ID', '数量', '成交价'],
                            include: [{
                                model: Product,
                                as: 'Product',
                                attributes: ['商品ID', '名称', '品牌']
                            }]
                        }
                    ]
                });

                res.status(201).json({
                    message: '订单创建成功',
                    data: {
                        订单ID: completeOrder.订单ID,
                        订单金额: totalOrderAmount,
                        收货人: customer.姓名,  // 从客户信息中获取
                        联系电话: customer.联系电话,  // 从客户信息中获取
                        配送地址: completeOrder.配送地址,
                        订单详情: completeOrder
                    }
                });
            } catch (error) {
                console.error('事务执行过程中出错:', error);
                if (transaction) {
                    try {
                        console.log('开始回滚事务...');
                        await transaction.rollback();
                        console.log('事务回滚成功');
                    } catch (rollbackError) {
                        console.error('事务回滚失败:', rollbackError);
                    }
                }
                throw error;
            }
        } catch (error) {
            console.error('购物车结算失败:', error);
            res.status(500).json({
                error: '结算失败',
                details: error.message
            });
        }
    }
}

module.exports = new CartController();
