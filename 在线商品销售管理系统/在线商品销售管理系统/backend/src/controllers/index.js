// 使用 CommonJS 模块系统
const database = require('../config/database');
const { Product } = require('../models/Product');
const Customer = require('../models/Customer');
const { SalesOrder } = require('../models/SalesOrder');
const { OrderDetail } = require('../models/OrderDetail');
const { StockLog } = require('../models/StockLog');
const UserAccount = require('../models/UserAccount');
const { Op, DataTypes } = require('sequelize');
const sequelize = database;
const path = require('path');
const fs = require('fs');

// 设置模型关联
Customer.hasMany(SalesOrder, { foreignKey: '客户ID', as: 'SalesOrders' });
SalesOrder.belongsTo(Customer, { foreignKey: '客户ID', as: 'Customer' });

// 使用复数别名 OrderDetails，并明确指定表名防止 Sequelize 自动复数化
SalesOrder.hasMany(OrderDetail, {
    foreignKey: '订单ID',
    as: 'OrderDetails',
    sourceKey: '订单ID'
});
OrderDetail.belongsTo(SalesOrder, {
    foreignKey: '订单ID',
    as: 'SalesOrder',
    targetKey: '订单ID'
});

Product.hasMany(OrderDetail, {
    foreignKey: '商品ID',
    as: 'OrderDetails',
    sourceKey: '商品ID'
});
OrderDetail.belongsTo(Product, {
    foreignKey: '商品ID',
    as: 'Product',
    targetKey: '商品ID'
});

Product.hasMany(StockLog, { foreignKey: '商品ID', as: 'StockLogs' });
StockLog.belongsTo(Product, { foreignKey: '商品ID', as: 'Product' });

// 添加一个独立函数用于格式化错误信息
function formatErrorDetails(error) {
    if (!error) return 'Unknown error (null or undefined)';

    let detailedMessage = {
        name: error.name,
        message: error.message
    };

    if (error.parent) {
        detailedMessage.parent = {
            name: error.parent.name,
            message: error.parent.message,
            code: error.parent.code,
            number: error.parent.number
        };
    }

    if (error.original) {
        detailedMessage.original = {
            message: error.original.message,
            code: error.original.code,
            number: error.original.number
        };
    }

    if (error.errors && Array.isArray(error.errors)) {
        detailedMessage.validationErrors = error.errors.map(err => ({
            message: err.message,
            type: err.type,
            path: err.path,
            value: err.value
        }));
    }

    return detailedMessage;
}

class Controller {
    constructor(database) {
        this.database = database;
    }

    // 帮助函数：获取详细的错误信息
    getDetailedErrorMessage(error) {
        return formatErrorDetails(error);
    }

    // 订单相关方法
    async createOrder(req, res) {
        let transaction;
        try {
            console.log('===== 开始创建订单 =====');
            console.log('请求体:', JSON.stringify(req.body, null, 2));

            const { customerId, orderDetails, paymentMethod, remarks, shippingAddress, contactPhone, receiverName } = req.body;

            console.log('解析后的参数:');
            console.log('- customerId:', customerId, typeof customerId);
            console.log('- orderDetails:', JSON.stringify(orderDetails, null, 2));
            console.log('- paymentMethod:', paymentMethod);
            console.log('- remarks:', remarks);
            console.log('- shippingAddress:', shippingAddress);
            console.log('- contactPhone:', contactPhone);
            console.log('- receiverName:', receiverName);

            // 验证必要参数
            if (!customerId || !orderDetails || !Array.isArray(orderDetails) || orderDetails.length === 0) {
                console.log('创建订单失败: 缺少必要参数或订单明细为空');
                return res.status(400).json({
                    error: '创建订单失败',
                    details: '缺少必要参数或订单明细为空'
                });
            }

            // 验证客户是否存在
            console.log('开始验证客户ID:', customerId);
            const customer = await Customer.findByPk(customerId);
            console.log('查询客户结果:', customer ? '存在' : '不存在');

            if (!customer) {
                console.log('创建订单失败: 客户不存在，ID=', customerId);
                return res.status(400).json({
                    error: '创建订单失败',
                    details: '客户不存在'
                });
            }

            // 验证所有商品是否存在且有足够库存
            for (const item of orderDetails) {
                if (!item.productId || !item.quantity || item.quantity <= 0 || !item.price || item.price <= 0) {
                    return res.status(400).json({
                        error: '创建订单失败',
                        details: '订单明细数据无效'
                    });
                }

                const product = await Product.findByPk(item.productId);
                if (!product) {
                    return res.status(400).json({
                        error: '创建订单失败',
                        details: `商品ID ${item.productId} 不存在`
                    });
                }

                if (product.库存量 < item.quantity) {
                    return res.status(400).json({
                        error: '创建订单失败',
                        details: `商品 ${product.名称} 库存不足`
                    });
                }
            }

            console.log('开始创建事务...');
            // 开启事务
            transaction = await database.transaction();
            console.log('事务创建成功');

            try {
                // 第一步：创建订单主表记录
                console.log('开始创建订单主表记录...');
                const order = await SalesOrder.create({
                    客户ID: customerId,
                    支付方式: paymentMethod || '现金',
                    订单状态: '已付款',  // 订单创建时就已付款
                    备注: remarks || '',
                    配送地址: shippingAddress || customer.地址 || ''
                }, {
                    transaction,
                    fields: ['客户ID', '支付方式', '订单状态', '备注', '配送地址']  // 明确指定要插入的字段
                });
                console.log('订单主表记录创建成功:', order.订单ID);

                if (!order || !order.订单ID) {
                    throw new Error('订单创建失败：未能获取订单ID');
                }

                // 第二步：创建订单明细
                console.log('开始创建订单明细...');
                let totalOrderAmount = 0;

                for (const item of orderDetails) {
                    const product = await Product.findByPk(item.productId);

                    // 计算小计金额
                    const subtotal = item.quantity * item.price;
                    totalOrderAmount += subtotal;

                    // 创建订单明细，不包含小计字段（因为它是计算列）
                    const orderDetail = await OrderDetail.create({
                        订单ID: order.订单ID,
                        商品ID: item.productId,
                        数量: item.quantity,
                        成交价: item.price
                    }, {
                        transaction,
                        fields: ['订单ID', '商品ID', '数量', '成交价']  // 移除小计字段
                    });

                    console.log('订单明细创建成功:', orderDetail.明细ID);

                    if (!orderDetail || !orderDetail.明细ID) {
                        throw new Error('订单明细创建失败：未能获取明细ID');
                    }

                    // 更新库存
                    const newStock = product.库存量 - item.quantity;
                    const updateData = {
                        库存量: newStock
                    };

                    // 如果库存降为0，自动将状态调整为下架
                    if (newStock === 0 && product.库存量 > 0) {
                        updateData.状态 = '下架';
                    }

                    await product.update(updateData, { transaction });
                    console.log('库存更新成功');

                    // 记录库存日志
                    await StockLog.create({
                        商品ID: item.productId,
                        变更数量: -item.quantity,
                        变更类型: '销售出库',
                        备注: `订单号: ${order.订单ID}, 明细ID: ${orderDetail.明细ID}`,
                        操作人: '系统'
                    }, {
                        transaction,
                        fields: ['商品ID', '变更数量', '变更类型', '备注', '操作人']  // 明确指定要插入的字段
                    });
                    console.log('库存日志记录成功');
                }

                // 注意：数据库中没有订单金额字段，订单金额将在查询时动态计算
                console.log('订单总金额:', totalOrderAmount);

                console.log('开始提交事务...');
                await transaction.commit();
                console.log('事务提交成功');

                // 获取完整的订单信息
                const completeOrder = await SalesOrder.findByPk(order.订单ID, {
                    include: [
                        {
                            model: Customer,
                            attributes: ['客户ID', '姓名', '联系电话']
                        },
                        {
                            model: OrderDetail,
                            as: 'OrderDetails',
                            attributes: ['明细ID', '商品ID', '数量', '成交价'],
                            include: [{
                                model: Product,
                                as: 'Product',
                                attributes: ['商品ID', '名称', '品牌', '条形码', '售价', '分类', '库存量', '状态', '上市日期']
                            }]
                        }
                    ]
                });

                res.status(201).json({
                    message: '订单创建成功',
                    data: completeOrder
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
            console.error('创建订单失败:', error);
            res.status(500).json({
                error: '创建订单失败',
                details: error.message
            });
        }
    }

    async getOrders(req, res) {
        console.log('=== getOrders方法被调用 ===');
        console.log('请求参数:', req.query);



        try {
            const {
                page = 1,
                limit = 10,
                status,
                startDate,
                endDate,
                customerId,
                orderId
            } = req.query;

            // 调试信息：打印分页参数
            console.log('=== 订单分页查询参数 ===');
            console.log('页码 (page):', page, '类型:', typeof page);
            console.log('每页数量 (limit):', limit, '类型:', typeof limit);
            console.log('转换后的limit:', parseInt(limit));

            const offset = (page - 1) * limit;
            console.log('计算的偏移量 (offset):', offset);

            const where = {};

            if (status) where.订单状态 = status;
            if (customerId) where.客户ID = customerId;
            if (orderId) where.订单ID = parseInt(orderId);
            if (startDate && endDate) {
                // 直接使用字符串格式，不让Sequelize转换为Date对象
                const startStr = startDate.split('T')[0] + ' 00:00:00';
                const endStr = endDate.split('T')[0] + ' 23:59:59';

                where.下单时间 = {
                    [Op.gte]: sequelize.literal(`'${startStr}'`),
                    [Op.lte]: sequelize.literal(`'${endStr}'`)
                };
            }

            console.log('查询条件 (where):', where);

            // 先查询总数
            console.log('步骤1: 查询订单总数...');
            const count = await SalesOrder.count({ where });
            console.log('总记录数 (count):', count);

            // 先查询订单ID列表（不包含关联，避免分页问题）
            console.log('步骤2: 查询订单ID列表...');
            const orderIds = await SalesOrder.findAll({
                where,
                attributes: ['订单ID'],
                limit: parseInt(limit),
                offset: parseInt(offset),
                order: [['订单ID', 'DESC']],
                raw: true
            });
            console.log('查询到的订单ID数量:', orderIds.length);

            // 如果没有订单，直接返回
            if (orderIds.length === 0) {
                return res.status(200).json({
                    message: '获取订单列表成功',
                    data: [],
                    pagination: {
                        total: count,
                        page: parseInt(page),
                        limit: parseInt(limit),
                        totalPages: Math.ceil(count / limit)
                    }
                });
            }

            // 根据订单ID查询完整的订单信息（包含关联）
            console.log('步骤3: 查询订单详细信息...');
            const ordersList = await SalesOrder.findAll({
                where: {
                    订单ID: {
                        [Op.in]: orderIds.map(o => o.订单ID)
                    }
                },
                include: [
                    {
                        model: Customer,
                        as: 'Customer',
                        attributes: ['客户ID', '姓名', '联系电话']
                    },
                    {
                        model: OrderDetail,
                        as: 'OrderDetails',
                        attributes: ['明细ID', '商品ID', '数量', '成交价']
                    }
                ],
                order: [['订单ID', 'DESC']]
            });
            console.log('查询成功，订单数量:', ordersList.length);

            // 处理订单数据，计算订单金额
            const ordersWithDetails = ordersList.map(order => {
                const orderJson = order.toJSON();

                // 计算订单总金额
                let orderAmount = 0;
                if (orderJson.OrderDetails && orderJson.OrderDetails.length > 0) {
                    orderAmount = orderJson.OrderDetails.reduce((sum, detail) => {
                        return sum + (detail.数量 * detail.成交价);
                    }, 0);
                }

                return {
                    ...orderJson,
                    customerName: orderJson.Customer?.姓名 || '未知客户',
                    订单金额: parseFloat(orderAmount.toFixed(2))
                };
            });

            console.log('处理后的订单数量:', ordersWithDetails.length);
            console.log('订单ID列表:', ordersWithDetails.map(o => o.订单ID));



            console.log('=== 返回给前端的数据 ===');
            console.log('处理后的订单数量:', ordersWithDetails.length);
            console.log('分页信息:', {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(count / limit)
            });

            res.status(200).json({
                message: '获取订单列表成功',
                data: ordersWithDetails,
                pagination: {
                    total: count,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(count / limit)
                }
            });
        } catch (error) {
            console.error('=== 获取订单列表失败 ===');
            console.error('错误类型:', error.name);
            console.error('错误消息:', error.message);
            console.error('错误堆栈:', error.stack);

            // 如果是数据库相关错误，打印更多详细信息
            if (error.parent) {
                console.error('数据库错误详情:', error.parent);
            }

            if (error.original) {
                console.error('原始错误:', error.original);
            }

            res.status(500).json({
                error: '获取订单列表失败',
                details: error.message,
                type: error.name,
                stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
            });
        }
    }

    async getOrderById(req, res) {
        try {
            const orderId = req.params.id;
            console.log('后端接收到的订单ID:', orderId);

            // 1. 查询订单基本信息
            const order = await SalesOrder.findByPk(orderId);
            if (!order) {
                return res.status(404).json({
                    error: '订单不存在'
                });
            }

            // 2. 查询客户信息
            const customer = await Customer.findByPk(order.客户ID);

            // 3. 查询订单明细
            const orderDetails = await OrderDetail.findAll({
                where: { 订单ID: orderId }
            });

            // 4. 为每个订单明细查询商品信息
            const orderDetailsWithProducts = await Promise.all(
                orderDetails.map(async (detail) => {
                    const product = await Product.findByPk(detail.商品ID);
                    const subtotal = detail.数量 * detail.成交价;

                    return {
                        明细ID: detail.明细ID,
                        商品ID: detail.商品ID,
                        商品名称: product?.名称 || '未知商品',
                        条形码: product?.条形码 || '',
                        数量: detail.数量,
                        成交价: detail.成交价,
                        小计: subtotal,
                        Product: product ? {
                            商品ID: product.商品ID,
                            名称: product.名称,
                            品牌: product.品牌,
                            条形码: product.条形码,
                            售价: product.售价,
                            分类: product.分类,
                            库存量: product.库存量,
                            状态: product.状态,
                            上市日期: product.上市日期
                        } : null
                    };
                })
            );

            console.log('订单明细数据:', orderDetailsWithProducts);

            // 处理订单数据，格式化返回结果
            const orderData = {
                ...order.toJSON(),
                Customer: customer ? customer.toJSON() : null,
                OrderDetails: orderDetailsWithProducts
            };

            res.status(200).json({
                message: '获取订单成功',
                data: orderData
            });
        } catch (error) {
            console.error('获取订单失败:', error);
            res.status(500).json({
                error: '获取订单失败',
                details: error.message
            });
        }
    }

    async updateOrder(req, res) {
        try {
            console.log('=== 更新订单 ===');
            console.log('订单ID:', req.params.id);
            console.log('请求体:', req.body);

            const orderId = req.params.id;
            const { salesOrder } = req.body;  // 从请求体中获取salesOrder对象

            if (!salesOrder) {
                console.log('错误: 缺少salesOrder数据');
                return res.status(400).json({
                    error: '更新订单失败',
                    details: '缺少更新数据'
                });
            }

            console.log('salesOrder数据:', salesOrder);

            const order = await SalesOrder.findByPk(orderId);
            if (!order) {
                return res.status(404).json({
                    error: '订单不存在'
                });
            }

            // 检查订单状态 - 已取消的订单不允许编辑
            if (order.订单状态 === '已取消') {
                return res.status(403).json({
                    error: '更新订单失败',
                    details: '已取消的订单不允许编辑'
                });
            }

            // 允许更新配送地址、备注和订单状态
            await order.update({
                配送地址: salesOrder.配送地址,
                备注: salesOrder.备注,
                订单状态: salesOrder.订单状态 || order.订单状态
            });

            // 获取更新后的完整订单信息
            const updatedOrder = await SalesOrder.findByPk(orderId, {
                include: [
                    {
                        model: Customer,
                        as: 'Customer',  // 添加as别名
                        attributes: ['客户ID', '姓名', '联系电话']
                    },
                    {
                        model: OrderDetail,
                        as: 'OrderDetails',
                        attributes: ['明细ID', '商品ID', '数量', '成交价'],
                        include: [{
                            model: Product,
                            as: 'Product',
                            attributes: ['商品ID', '名称', '品牌', '条形码', '售价', '分类', '库存量', '状态', '上市日期']
                        }]
                    }
                ]
            });

            // 手动计算订单总金额
            const orderJson = updatedOrder.toJSON();
            let totalAmount = 0;
            if (orderJson.OrderDetails && orderJson.OrderDetails.length > 0) {
                totalAmount = orderJson.OrderDetails.reduce((sum, detail) => {
                    const detailTotal = detail.数量 * detail.成交价;
                    return sum + detailTotal;
                }, 0);
            }

            // 将计算的总金额添加到响应中
            const responseData = {
                ...orderJson,
                订单金额: totalAmount
            };

            res.status(200).json({
                message: '订单更新成功',
                data: responseData
            });
        } catch (error) {
            console.error('=== 更新订单失败 ===');
            console.error('错误类型:', error.name);
            console.error('错误消息:', error.message);
            console.error('错误堆栈:', error.stack);

            res.status(500).json({
                error: '更新订单失败',
                details: error.message,
                type: error.name
            });
        }
    }

    async deleteOrder(req, res) {
        let transaction;
        try {
            const orderId = req.params.id;
            const order = await SalesOrder.findByPk(orderId, {
                include: [{
                    model: OrderDetail,
                    as: 'OrderDetails'
                }]
            });

            if (!order) {
                return res.status(404).json({
                    error: '订单不存在'
                });
            }

            // 开启事务
            transaction = await database.transaction();

            try {
                // 恢复库存
                for (const detail of order.OrderDetails) {
                    const product = await Product.findByPk(detail.商品ID);
                    if (product) {
                        const newStock = product.库存量 + detail.数量;
                        const updateData = {
                            库存量: newStock
                        };

                        // 如果库存从0恢复，自动将状态调整为在售
                        if (product.库存量 === 0 && newStock > 0) {
                            updateData.状态 = '在售';
                        }

                        await product.update(updateData, { transaction });

                        // 记录库存日志
                        await StockLog.create({
                            商品ID: detail.商品ID,
                            变更数量: detail.数量,
                            变更类型: '库存调整',
                            备注: `订单${orderId}删除，恢复库存${product.库存量 === 0 && newStock > 0 ? '，库存恢复自动上架' : ''}`,
                            操作人: '系统'
                        }, {
                            transaction,
                            fields: ['商品ID', '变更数量', '变更类型', '备注', '操作人']  // 明确指定要插入的字段
                        });
                    }
                }

                // 删除订单明细
                await OrderDetail.destroy({
                    where: { 订单ID: orderId },
                    transaction
                });

                // 删除订单
                await order.destroy({ transaction });

                // 提交事务
                await transaction.commit();

                res.status(200).json({
                    message: '订单删除成功',
                    id: orderId
                });
            } catch (error) {
                // 只有在事务存在时才回滚
                if (transaction) {
                    try {
                        await transaction.rollback();
                    } catch (rollbackError) {
                        console.error('事务回滚失败:', rollbackError);
                    }
                }
                throw error;
            }
        } catch (error) {
            console.error('删除订单失败:', error);
            res.status(500).json({
                error: '删除订单失败',
                details: error.message
            });
        }
    }

    // 测试方法
    async testMethod(req, res) {
        console.log('测试方法被调用');
        res.json({
            message: '控制器测试成功',
            timestamp: new Date().toISOString(),
            query: req.query
        });
    }

    // 简化的订单测试方法
    async testOrders(req, res) {
        try {
            console.log('=== 测试订单查询 ===');
            console.log('请求参数:', req.query);

            // 测试SalesOrder模型
            console.log('测试SalesOrder模型...');
            const count = await SalesOrder.count();
            console.log('订单总数:', count);

            res.json({
                message: '订单测试成功',
                totalOrders: count,
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            console.error('订单测试失败:', error);
            res.status(500).json({
                error: '订单测试失败',
                details: error.message,
                stack: error.stack
            });
        }
    }

    // 简化的getOrders方法用于调试
    async debugOrders(req, res) {
        try {
            console.log('=== 调试订单查询 ===');
            console.log('请求参数:', req.query);

            const { page = 1, limit = 5 } = req.query;

            // 第一步：测试简单查询
            console.log('步骤1: 测试简单查询...');
            const simpleOrders = await SalesOrder.findAll({
                limit: parseInt(limit),
                order: [['订单ID', 'DESC']]
            });
            console.log('简单查询成功，订单数量:', simpleOrders.length);

            // 第二步：测试带Customer关联的查询
            console.log('步骤2: 测试Customer关联...');
            const ordersWithCustomer = await SalesOrder.findAll({
                include: [{
                    model: Customer,
                    as: 'Customer',
                    attributes: ['客户ID', '姓名', '联系电话']
                }],
                limit: parseInt(limit),
                order: [['订单ID', 'DESC']]
            });
            console.log('Customer关联查询成功，订单数量:', ordersWithCustomer.length);

            res.json({
                message: '调试查询成功',
                simpleCount: simpleOrders.length,
                customerCount: ordersWithCustomer.length,
                sampleOrder: simpleOrders[0] || null
            });

        } catch (error) {
            console.error('调试查询失败:', error);
            res.status(500).json({
                error: '调试查询失败',
                details: error.message,
                stack: error.stack
            });
        }
    }

    // 客户订单查询API
    async getCustomerOrders(req, res) {
        try {
            console.log('=== 客户订单查询开始 ===');
            console.log('请求参数:', req.query);

            const {
                customerId,
                page = 1,
                limit = 10,
                status,
                startDate,
                endDate
            } = req.query;

            console.log('解析后的参数:', { customerId, page, limit, status, startDate, endDate });

            // 验证客户ID
            if (!customerId) {
                console.log('错误: 缺少客户ID');
                return res.status(400).json({
                    error: '获取订单列表失败',
                    details: '缺少客户ID'
                });
            }

            const offset = (page - 1) * limit;
            const where = { 客户ID: parseInt(customerId) };

            console.log('查询条件构建:', where);

            // 按订单状态筛选
            if (status) {
                where.订单状态 = status;
            }

            // 按时间范围筛选
            if (startDate && endDate) {
                // 直接使用字符串格式，不让Sequelize转换为Date对象
                const startStr = startDate.split('T')[0] + ' 00:00:00';
                const endStr = endDate.split('T')[0] + ' 23:59:59';

                where.下单时间 = {
                    [Op.gte]: sequelize.literal(`'${startStr}'`),
                    [Op.lte]: sequelize.literal(`'${endStr}'`)
                };
            }

            console.log('最终查询条件:', where);
            console.log('分页参数:', { page: parseInt(page), limit: parseInt(limit), offset });

            // 先测试简单的查询
            console.log('测试SalesOrder模型是否可用...');
            if (!SalesOrder) {
                throw new Error('SalesOrder模型未定义');
            }

            // 分别查询 count 和 rows 以避免 SQL Server 子查询问题
            console.log('开始查询订单数量...');
            const count = await SalesOrder.count({ where });
            console.log('订单总数:', count);

            // 先查询订单ID列表（不包含关联，避免分页问题）
            console.log('开始查询订单ID列表...');
            const orderIds = await SalesOrder.findAll({
                where,
                attributes: ['订单ID'],
                limit: parseInt(limit),
                offset: parseInt(offset),
                order: [['订单ID', 'DESC']],
                raw: true
            });

            console.log('查询到的订单ID数量:', orderIds.length);
            console.log('订单ID列表:', orderIds.map(o => o.订单ID));

            // 如果没有订单，直接返回
            if (orderIds.length === 0) {
                return res.status(200).json({
                    message: '获取订单列表成功',
                    data: [],
                    pagination: {
                        total: count,
                        page: parseInt(page),
                        limit: parseInt(limit),
                        totalPages: Math.ceil(count / limit)
                    }
                });
            }

            // 根据订单ID查询完整的订单信息（包含关联）
            console.log('开始查询订单详细信息...');
            const orders = await SalesOrder.findAll({
                where: {
                    订单ID: {
                        [Op.in]: orderIds.map(o => o.订单ID)
                    }
                },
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
                            attributes: ['商品ID', '名称', '品牌', '条形码', '售价', '分类', '库存量', '状态', '上市日期']
                        }]
                    }
                ],
                order: [['订单ID', 'DESC']]
            });

            console.log('查询到的完整订单数量:', orders.length);

            // 处理订单数据，动态计算订单金额
            const ordersWithDetails = orders.map(order => {
                const orderJson = order.toJSON();

                // 计算订单总金额（从订单明细中计算）
                let orderAmount = 0;
                if (orderJson.OrderDetails && orderJson.OrderDetails.length > 0) {
                    orderAmount = orderJson.OrderDetails.reduce((sum, detail) => {
                        const detailTotal = detail.数量 * detail.成交价;
                        return sum + detailTotal;
                    }, 0);
                }

                return {
                    ...orderJson,
                    订单金额: orderAmount
                };
            });

            res.status(200).json({
                message: '获取订单列表成功',
                data: ordersWithDetails,
                pagination: {
                    total: count,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(count / limit)
                }
            });
        } catch (error) {
            console.error('=== 获取客户订单列表失败 ===');
            console.error('错误类型:', error.name);
            console.error('错误消息:', error.message);
            console.error('错误堆栈:', error.stack);

            // 如果是数据库相关错误，打印更多详细信息
            if (error.parent) {
                console.error('数据库错误详情:', error.parent);
            }

            res.status(500).json({
                error: '获取订单列表失败',
                details: error.message,
                type: error.name
            });
        }
    }

    // 获取单个客户订单详情
    async getCustomerOrderById(req, res) {
        try {
            const orderId = req.params.id;
            const { customerId } = req.query;

            // 验证客户ID
            if (!customerId) {
                return res.status(400).json({
                    error: '获取订单详情失败',
                    details: '缺少客户ID'
                });
            }

            // 查询订单
            const order = await SalesOrder.findByPk(orderId, {
                include: [
                    {
                        model: Customer,
                        attributes: ['客户ID', '姓名', '联系电话', '地址']
                    },
                    {
                        model: OrderDetail,
                        as: 'OrderDetails',
                        attributes: ['明细ID', '商品ID', '数量', '成交价'],
                        include: [{
                            model: Product,
                            as: 'Product',
                            attributes: ['商品ID', '名称', '品牌', '条形码', '售价', '分类', '库存量', '状态', '上市日期']
                        }]
                    }
                ]
            });

            if (!order) {
                return res.status(404).json({
                    error: '获取订单详情失败',
                    details: '订单不存在'
                });
            }

            // 验证订单是否属于该客户
            if (order.客户ID !== parseInt(customerId)) {
                return res.status(403).json({
                    error: '获取订单详情失败',
                    details: '无权查看此订单'
                });
            }

            // 处理订单数据
            const orderJson = order.toJSON();

            // 优先使用数据库中的订单金额字段，如果为空则重新计算
            let orderAmount = orderJson.订单金额;

            // 如果订单金额为空或为0，则计算订单总金额
            if (!orderAmount) {
                if (orderJson.OrderDetails && orderJson.OrderDetails.length > 0) {
                    orderAmount = orderJson.OrderDetails.reduce((sum, detail) => {
                        const detailTotal = detail.数量 * detail.成交价;
                        return sum + detailTotal;
                    }, 0);
                }
            }

            const orderWithDetails = {
                ...orderJson,
                订单金额: orderAmount
            };

            res.status(200).json({
                message: '获取订单详情成功',
                data: orderWithDetails
            });
        } catch (error) {
            console.error('获取订单详情失败:', error);
            res.status(500).json({
                error: '获取订单详情失败',
                details: error.message
            });
        }
    }

    // 订单取消功能
    async cancelOrder(req, res) {
        let transaction;
        try {
            const orderId = req.params.id;
            const { customerId } = req.body;

            // 验证客户ID
            if (!customerId) {
                return res.status(400).json({
                    error: '取消订单失败',
                    details: '缺少客户ID'
                });
            }

            // 查询订单
            const order = await SalesOrder.findByPk(orderId, {
                include: [
                    {
                        model: Customer,
                        as: 'Customer',
                        attributes: ['客户ID', '姓名']
                    },
                    {
                        model: OrderDetail,
                        as: 'OrderDetails',
                        include: [{
                            model: Product,
                            as: 'Product',
                            attributes: ['商品ID', '名称']
                        }]
                    }
                ]
            });

            if (!order) {
                return res.status(404).json({
                    error: '取消订单失败',
                    details: '订单不存在'
                });
            }

            // 验证订单是否属于该客户
            if (order.客户ID !== parseInt(customerId)) {
                return res.status(403).json({
                    error: '取消订单失败',
                    details: '无权取消此订单'
                });
            }

            // 验证订单状态是否为"待处理"
            if (order.订单状态 !== '待处理') {
                return res.status(400).json({
                    error: '取消订单失败',
                    details: `订单状态为"${order.订单状态}"，只能取消"待处理"状态的订单`
                });
            }

            // 开启事务
            transaction = await database.transaction();

            try {
                // 更新订单状态为"已取消"
                await order.update({
                    订单状态: '已取消'
                }, { transaction });

                // 恢复库存
                for (const detail of order.OrderDetails) {
                    const product = await Product.findByPk(detail.商品ID, { transaction });
                    if (product) {
                        const newStock = product.库存量 + detail.数量;
                        const updateData = {
                            库存量: newStock
                        };

                        // 如果库存从0恢复，自动将状态调整为在售
                        if (product.库存量 === 0 && newStock > 0) {
                            updateData.状态 = '在售';
                        }

                        await product.update(updateData, { transaction });

                        // 记录库存日志（变更类型必须是：库存调整、销售出库、采购入库）
                        await StockLog.create({
                            商品ID: detail.商品ID,
                            变更数量: detail.数量,
                            变更类型: '库存调整',  // 使用允许的值
                            备注: `订单取消 - 订单ID: ${orderId}, 客户: ${order.Customer.姓名}, 恢复库存${product.库存量 === 0 && newStock > 0 ? '，库存恢复自动上架' : ''}`,
                            操作人: order.Customer.姓名
                        }, {
                            transaction,
                            fields: ['商品ID', '变更数量', '变更类型', '备注', '操作人']
                        });
                    }
                }

                // 提交事务
                await transaction.commit();

                res.status(200).json({
                    message: '订单已取消，库存已恢复',
                    data: {
                        订单ID: order.订单ID,
                        订单状态: '已取消'
                    }
                });
            } catch (error) {
                if (transaction) {
                    try {
                        await transaction.rollback();
                    } catch (rollbackError) {
                        console.error('事务回滚失败:', rollbackError);
                    }
                }
                throw error;
            }
        } catch (error) {
            console.error('取消订单失败:', error);
            res.status(500).json({
                error: '取消订单失败',
                details: error.message
            });
        }
    }

    // 客户相关方法
    async getCustomers(req, res) {
        try {
            const { page = 1, limit = 10, name, phone, level, customerId } = req.query;
            const offset = (page - 1) * limit;

            const where = {};
            if (name) where.姓名 = { [Op.like]: `%${name}%` };
            if (phone) where.联系电话 = { [Op.like]: `%${phone}%` };
            if (level) where.会员等级 = level;
            if (customerId) where.客户ID = parseInt(customerId);

            const { count, rows } = await Customer.findAndCountAll({
                where,
                attributes: ['客户ID', '姓名', '联系电话', '会员等级', '电子邮箱', '地址'],
                limit: parseInt(limit),
                offset: parseInt(offset),
                order: [['客户ID', 'DESC']]
            });

            // 处理 NULL 字段
            const processedRows = rows.map(customer => {
                const customerData = customer.toJSON();
                Object.keys(customerData).forEach(key => {
                    if (customerData[key] === null) {
                        customerData[key] = '无';
                    }
                });
                return customerData;
            });

            res.status(200).json({
                message: '获取客户列表成功',
                data: processedRows,
                pagination: {
                    total: count,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(count / limit)
                }
            });
        } catch (error) {
            console.error('获取客户列表失败:', error);
            res.status(500).json({
                error: '获取客户列表失败',
                details: error.message
            });
        }
    }

    async getCustomerById(req, res) {
        try {
            const customerId = req.params.id;
            console.log('获取客户详情，客户ID:', customerId);

            // 使用原生SQL查询避免关联问题
            const [results] = await sequelize.query(
                'SELECT * FROM Customer WHERE 客户ID = :customerId',
                {
                    replacements: { customerId: customerId },
                    type: sequelize.QueryTypes.SELECT
                }
            );

            if (!results) {
                console.log('客户不存在，ID:', customerId);
                return res.status(404).json({
                    error: '客户不存在'
                });
            }

            console.log('客户查询成功:', results);
            res.status(200).json({
                message: '获取客户成功',
                data: results
            });
        } catch (error) {
            console.error('获取客户失败:', error);
            console.error('错误详情:', error.stack);
            res.status(500).json({
                error: '获取客户失败',
                details: error.message
            });
        }
    }

    async updateCustomer(req, res) {
        try {
            const customerId = req.params.id;
            const customerData = req.body;

            const customer = await Customer.findByPk(customerId);
            if (!customer) {
                return res.status(404).json({
                    error: '客户不存在'
                });
            }

            await customer.update(customerData);
            res.status(200).json({
                message: '客户更新成功',
                data: customer
            });
        } catch (error) {
            console.error('更新客户失败:', error);
            res.status(500).json({
                error: '更新客户失败',
                details: error.message
            });
        }
    }

    async deleteCustomer(req, res) {
        try {
            const customerId = req.params.id;
            const customer = await Customer.findByPk(customerId);

            if (!customer) {
                return res.status(404).json({
                    error: '客户不存在'
                });
            }

            // 检查客户是否有相关订单
            const hasOrders = await SalesOrder.findOne({
                where: { 客户ID: customerId }
            });

            if (hasOrders) {
                return res.status(400).json({
                    error: '无法删除客户',
                    details: '该客户存在相关订单记录'
                });
            }

            await customer.destroy();
            res.status(200).json({
                message: '客户删除成功',
                id: customerId
            });
        } catch (error) {
            console.error('删除客户失败:', error);
            res.status(500).json({
                error: '删除客户失败',
                details: error.message
            });
        }
    }

    // 检查客户ID是否存在
    async checkCustomerIdExists(req, res) {
        try {
            const customerId = req.params.id;
            const customer = await Customer.findByPk(customerId);

            res.status(200).json({
                exists: !!customer
            });
        } catch (error) {
            console.error('检查客户ID失败:', error);
            res.status(500).json({
                error: '检查客户ID失败',
                details: error.message
            });
        }
    }

    // 批量删除客户（仅供管理员使用）
    async bulkDeleteCustomers(req, res) {
        try {
            // 验证用户权限 - 此方法只允许管理员使用
            const userRole = req.headers['user-role'];
            if (userRole !== '管理') {
                return res.status(403).json({
                    error: '权限不足',
                    details: '只有管理员可以执行批量删除操作'
                });
            }

            const { ids, condition } = req.body;
            let deletedCount = 0;

            // 开启事务
            const transaction = await database.transaction();

            try {
                if (ids && Array.isArray(ids) && ids.length > 0) {
                    // 按ID列表删除
                    deletedCount = await Customer.destroy({
                        where: {
                            客户ID: {
                                [Op.in]: ids
                            }
                        },
                        transaction
                    });
                } else if (condition && typeof condition === 'object') {
                    // 按条件删除
                    deletedCount = await Customer.destroy({
                        where: condition,
                        transaction
                    });
                } else {
                    await transaction.rollback();
                    return res.status(400).json({
                        error: '参数错误',
                        details: '必须提供有效的IDs数组或删除条件'
                    });
                }

                // 提交事务
                await transaction.commit();

                res.status(200).json({
                    message: '批量删除客户成功',
                    deletedCount
                });
            } catch (error) {
                // 回滚事务
                await transaction.rollback();
                throw error;
            }
        } catch (error) {
            console.error('批量删除客户失败:', error);
            res.status(500).json({
                error: '批量删除客户失败',
                details: error.message
            });
        }
    }

    // 商品相关方法
    async createProduct(req, res) {
        try {
            const productData = req.body;
            const product = await Product.create(productData);
            res.status(201).json({
                message: '商品创建成功',
                data: product
            });
        } catch (error) {
            console.error('创建商品失败:', error);
            res.status(500).json({
                error: '创建商品失败',
                details: error.message
            });
        }
    }

    async getProducts(req, res) {
        try {
            const { page = 1, limit = 10, category, brand, status, productId, name, lowStock } = req.query;
            const offset = (page - 1) * limit;

            const where = {};
            if (category) where.分类 = category;
            if (brand) where.品牌 = brand;
            if (status) where.状态 = status;
            if (productId) where.商品ID = productId;
            if (name) where.名称 = { [Op.like]: `%${name}%` };

            // 支持筛选低库存商品（注意：数据库中没有库存预警阈值字段，此功能暂时禁用）
            // if (lowStock === 'true') {
            //     where[Op.and] = database.where(
            //         database.col('库存量'),
            //         Op.lte,
            //         database.col('库存预警阈值')
            //     );
            // }

            // 首先检查并自动下架库存为0的商品
            try {
                const zeroStockProducts = await Product.findAll({
                    where: {
                        库存量: 0,
                        状态: '在售'
                    }
                });

                if (zeroStockProducts.length > 0) {
                    console.log(`发现 ${zeroStockProducts.length} 个库存为0的在售商品，自动下架`);

                    for (const product of zeroStockProducts) {
                        await product.update({ 状态: '下架' });
                        console.log(`商品 ${product.商品ID} (${product.名称}) 库存为0，已自动下架`);

                        // 记录库存日志（变更类型必须是：库存调整、销售出库、采购入库）
                        await StockLog.create({
                            商品ID: product.商品ID,
                            变更数量: 0,
                            变更类型: '库存调整',  // 使用允许的值
                            备注: '库存为0自动下架',
                            操作人: '系统'
                        }, {
                            fields: ['商品ID', '变更数量', '变更类型', '备注', '操作人']
                        });
                    }
                }
            } catch (autoUpdateError) {
                console.error('自动下架库存为0商品时出错:', autoUpdateError);
                // 不影响正常的商品列表获取
            }

            const { count, rows } = await Product.findAndCountAll({
                where,
                limit: parseInt(limit),
                offset: parseInt(offset),
                order: [['商品ID', 'DESC']]
            });

            // 在返回数据中标记低库存商品（注意：数据库中没有库存预警阈值字段，使用固定阈值10）
            const productsWithLowStockFlag = rows.map(product => {
                const productData = product.toJSON();
                // 判断是否为低库存商品（库存量 <= 10）
                productData.isLowStock = productData.库存量 <= 10;
                return productData;
            });

            res.status(200).json({
                message: '获取商品列表成功',
                data: productsWithLowStockFlag,
                pagination: {
                    total: count,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(count / limit)
                }
            });
        } catch (error) {
            console.error('获取商品列表失败:', error);
            res.status(500).json({
                error: '获取商品列表失败',
                details: error.message
            });
        }
    }

    async getProductById(req, res) {
        try {
            const productId = req.params.id;
            const product = await Product.findByPk(productId);

            if (!product) {
                return res.status(404).json({
                    error: '商品不存在'
                });
            }

            // 检查库存为0的在售商品并自动下架
            if (product.库存量 === 0 && product.状态 === '在售') {
                console.log(`商品 ${product.商品ID} (${product.名称}) 库存为0，自动下架`);

                await product.update({ 状态: '下架' });

                // 记录库存日志（变更类型必须是：库存调整、销售出库、采购入库）
                await StockLog.create({
                    商品ID: product.商品ID,
                    变更数量: 0,
                    变更类型: '库存调整',  // 使用允许的值
                    备注: '库存为0自动下架',
                    操作人: '系统'
                });

                // 重新获取更新后的商品信息
                await product.reload();
            }

            res.status(200).json({
                message: '获取商品成功',
                data: product
            });
        } catch (error) {
            console.error('获取商品失败:', error);
            res.status(500).json({
                error: '获取商品失败',
                details: error.message
            });
        }
    }

    async updateProduct(req, res) {
        try {
            const productId = req.params.id;
            const productData = req.body;

            const product = await Product.findByPk(productId);
            if (!product) {
                return res.status(404).json({
                    error: '商品不存在'
                });
            }

            await product.update(productData);
            res.status(200).json({
                message: '商品更新成功',
                data: product
            });
        } catch (error) {
            console.error('更新商品失败:', error);
            res.status(500).json({
                error: '更新商品失败',
                details: error.message
            });
        }
    }

    async deleteProduct(req, res) {
        let transaction;
        try {
            const productId = req.params.id;
            const product = await Product.findByPk(productId);

            if (!product) {
                return res.status(404).json({
                    error: '商品不存在'
                });
            }

            // 检查是否有订单明细引用该商品
            const orderDetailCount = await OrderDetail.count({
                where: { 商品ID: productId }
            });

            if (orderDetailCount > 0) {
                return res.status(400).json({
                    error: '无法删除商品',
                    details: '该商品已被用于订单，无法删除。如需停用，请将商品状态设置为"下架"'
                });
            }

            // 检查是否有库存日志引用该商品
            const stockLogCount = await StockLog.count({
                where: { 商品ID: productId }
            });

            if (stockLogCount > 0) {
                return res.status(400).json({
                    error: '无法删除商品',
                    details: '该商品有库存变更记录，无法删除。如需停用，请将商品状态设置为"下架"'
                });
            }

            // 开启事务
            transaction = await database.transaction();

            try {
                // 删除商品
                await product.destroy({ transaction });

                // 尝试删除商品图片
                try {
                    const imagePath = path.join(__dirname, '../../../商品', `${productId}.png`);
                    if (fs.existsSync(imagePath)) {
                        fs.unlinkSync(imagePath);
                        console.log('商品图片删除成功:', imagePath);
                    }
                } catch (imageError) {
                    console.error('删除商品图片失败:', imageError);
                    // 图片删除失败不影响商品删除操作
                }

                // 提交事务
                await transaction.commit();

                res.status(200).json({
                    message: '商品删除成功',
                    id: productId
                });
            } catch (error) {
                // 回滚事务
                if (transaction) await transaction.rollback();
                throw error;
            }
        } catch (error) {
            console.error('删除商品失败:', error);
            res.status(500).json({
                error: '删除商品失败',
                details: error.message
            });
        }
    }

    // 检查商品ID是否存在
    async checkProductIdExists(req, res) {
        try {
            const productId = req.params.id;
            const product = await Product.findByPk(productId);

            res.status(200).json({
                exists: !!product
            });
        } catch (error) {
            console.error('检查商品ID失败:', error);
            res.status(500).json({
                error: '检查商品ID失败',
                details: error.message
            });
        }
    }

    // 上传商品图片
    async uploadProductImage(req, res) {
        try {
            console.log('接收到图片上传请求');

            if (!req.files || Object.keys(req.files).length === 0) {
                return res.status(400).json({
                    error: '没有上传文件'
                });
            }

            const productId = req.body.productId;
            console.log('商品ID:', productId);

            // 验证商品是否存在
            const product = await Product.findByPk(productId);
            if (!product) {
                return res.status(404).json({
                    error: '商品不存在'
                });
            }

            const imageFile = req.files.image;
            console.log('图片文件:', imageFile.name);

            // 确保图片是PNG格式
            if (imageFile.mimetype !== 'image/png') {
                return res.status(400).json({
                    error: '只能上传PNG格式的图片'
                });
            }

            // 设置保存路径，使用商品ID作为文件名
            const uploadPath = path.join(__dirname, '../../../商品', `${productId}.png`);
            console.log('保存路径:', uploadPath);

            // 确保目录存在
            const dir = path.dirname(uploadPath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }

            // 移动文件
            await imageFile.mv(uploadPath);
            console.log('图片上传成功');

            res.status(200).json({
                message: '图片上传成功',
                path: `/images/products/${productId}.png`
            });
        } catch (error) {
            console.error('上传商品图片失败:', error);
            res.status(500).json({
                error: '上传商品图片失败',
                details: error.message
            });
        }
    }

    // 获取操作日志列表
    async getStockLogs(req, res) {
        try {
            const { page = 1, limit = 10, 商品ID, 变更类型, startDate, endDate } = req.query
            const offset = (page - 1) * limit

            const where = {}
            if (商品ID) where.商品ID = 商品ID
            if (变更类型) where.变更类型 = 变更类型
            if (startDate && endDate) {
                // 直接使用字符串格式，不让Sequelize转换为Date对象
                const startStr = startDate.split('T')[0] + ' 00:00:00';
                const endStr = endDate.split('T')[0] + ' 23:59:59';

                where.变更时间 = {
                    [Op.gte]: sequelize.literal(`'${startStr}'`),
                    [Op.lte]: sequelize.literal(`'${endStr}'`)
                };
            }

            const { count, rows } = await StockLog.findAndCountAll({
                where,
                include: [{
                    model: Product,
                    as: 'Product',
                    attributes: ['名称']
                }],
                order: [['变更时间', 'DESC']],
                offset: parseInt(offset),
                limit: parseInt(limit)
            })

            res.json({
                data: rows,
                pagination: {
                    total: count,
                    page: parseInt(page),
                    limit: parseInt(limit)
                }
            })
        } catch (error) {
            console.error('获取库存日志失败:', error);
            res.status(500).json({ error: error.message })
        }
    }

    // 创建库存日志
    async createStockLog(req, res) {
        try {
            const { 商品ID, 变更数量, 变更类型, 备注, 操作人 } = req.body;

            // 验证必要参数
            if (!商品ID || 变更数量 === undefined || !变更类型) {
                return res.status(400).json({
                    error: '创建库存日志失败',
                    details: '缺少必要参数'
                });
            }

            // 验证商品是否存在
            const product = await Product.findByPk(商品ID);
            if (!product) {
                return res.status(400).json({
                    error: '创建库存日志失败',
                    details: '商品不存在'
                });
            }

            // 创建库存日志
            const stockLog = await StockLog.create({
                商品ID,
                变更数量,
                变更类型,
                备注: 备注 || '',
                操作人: 操作人 || '系统'
            });

            // 更新商品库存（仅当库存日志是手动创建的）
            if (req.body.updateStock !== false) {
                const newStock = product.库存量 + 变更数量;
                const updateData = {
                    库存量: newStock
                };

                // 如果库存降为0，自动将状态调整为下架
                if (newStock === 0 && product.库存量 > 0) {
                    updateData.状态 = '下架';
                }

                await product.update(updateData);
            }

            res.status(201).json({
                message: '库存日志创建成功',
                data: stockLog
            });
        } catch (error) {
            console.error('创建库存日志失败:', error);
            res.status(500).json({
                error: '创建库存日志失败',
                details: error.message
            });
        }
    }

    // 用户登录方法
    async login(req, res) {
        try {
            console.log('=== 登录请求开始 ===');
            console.log('请求体内容:', JSON.stringify(req.body, null, 2));
            const { 电子邮箱, 密码 } = req.body;
            console.log('解析后的参数:');
            console.log('- 电子邮箱:', 电子邮箱);
            console.log('- 密码:', 密码);  // 直接显示密码

            if (!电子邮箱 || !密码) {
                console.log('登录失败: 电子邮箱或密码为空');
                return res.status(400).json({
                    error: '电子邮箱和密码不能为空'
                });
            }

            console.log('开始查询数据库...');
            const user = await UserAccount.findOne({
                where: { 电子邮箱 }
            });

            if (!user) {
                console.log('登录失败: 未找到用户');
                return res.status(401).json({
                    error: '电子邮箱或密码错误'
                });
            }

            console.log('找到用户记录:', {
                用户ID: user.用户ID,
                用户名: user.用户名,
                密码: user.密码,  // 显示数据库中的密码
                电子邮箱: user.电子邮箱,
                身份: user.身份
            });

            console.log('开始验证密码...');
            console.log('输入的密码:', 密码);
            console.log('数据库中的密码:', user.密码);

            if (user.密码 !== 密码) {
                console.log('登录失败: 密码不匹配');
                return res.status(401).json({
                    error: '电子邮箱或密码错误'
                });
            }
            console.log('密码验证通过');

            // 登录成功，返回用户信息（不包含密码）
            const userInfo = {
                用户ID: user.用户ID,
                用户名: user.用户名,
                电子邮箱: user.电子邮箱,
                身份: user.身份
            };

            // 如果是客户身份，查询对应的客户信息
            if (user.身份 === '客户') {
                console.log('用户是客户身份，查询客户信息...');
                const customer = await Customer.findOne({
                    where: { 电子邮箱: user.电子邮箱 }
                });

                if (customer) {
                    console.log('找到关联的客户信息:', customer.客户ID);
                    // 将客户信息添加到用户信息中
                    userInfo.客户ID = customer.客户ID;
                    userInfo.姓名 = customer.姓名;
                    userInfo.联系电话 = customer.联系电话;
                    userInfo.地址 = customer.地址;
                    userInfo.会员等级 = customer.会员等级;
                } else {
                    console.log('未找到关联的客户信息');
                }
            }

            console.log('登录成功，返回用户信息:', userInfo);
            console.log('=== 登录请求结束 ===');

            res.status(200).json({
                message: '登录成功',
                user: userInfo
            });
        } catch (error) {
            console.error('登录过程发生错误:', error);
            // 使用全局函数
            console.error('错误详情:', formatErrorDetails(error));
            res.status(500).json({
                error: '登录失败',
                details: error.message
            });
        }
    }

    // 用户注册方法
    async register(req, res) {
        try {
            console.log('=== 注册请求开始 ===');
            console.log('请求体内容:', JSON.stringify(req.body, null, 2));

            const { 用户名, 密码, 电子邮箱, 姓名, 联系电话, 地址 } = req.body;

            console.log('解析后的参数:');
            console.log('- 用户名:', 用户名);
            console.log('- 电子邮箱:', 电子邮箱);
            console.log('- 姓名:', 姓名);
            console.log('- 联系电话:', 联系电话);
            console.log('- 地址:', 地址);

            // 验证必填字段
            if (!用户名 || !密码 || !电子邮箱 || !姓名) {
                const errorMsg = '注册失败: 缺少必填字段';
                console.log(errorMsg);
                return res.status(400).json({
                    error: '用户名、密码、电子邮箱和姓名为必填项'
                });
            }

            try {
                // 测试数据库连接
                console.log('测试数据库连接...');
                await sequelize.authenticate();
                console.log('数据库连接成功');

                // 创建事务以确保两个表的数据一致性
                console.log('开始创建事务...');
                const result = await sequelize.transaction(async (t) => {
                    console.log('开始创建用户账户...');

                    // 尝试方式1: 使用Sequelize模型，省略ID字段
                    try {
                        console.log('尝试使用Sequelize模型创建用户...');
                        // 不指定用户ID字段
                        const userModelData = {
                            用户名,
                            密码,
                            电子邮箱,
                            身份: '客户'
                        };
                        console.log('用户数据:', userModelData);

                        const newUser = await UserAccount.create(userModelData, {
                            transaction: t,
                            // 关闭模型验证
                            validate: false
                        });

                        console.log('创建用户账户成功(模型方式):', newUser.toJSON());

                        // 创建客户信息 - 同样不指定ID
                        console.log('开始创建客户信息...');
                        const customerData = {
                            姓名,
                            联系电话,
                            电子邮箱,
                            地址,
                            会员等级: '普通'
                        };
                        console.log('客户数据:', customerData);

                        const newCustomer = await Customer.create(customerData, {
                            transaction: t,
                            validate: false
                        });

                        console.log('创建客户信息成功:', newCustomer.toJSON());

                        return { newUser, newCustomer };
                    } catch (modelError) {
                        // 如果模型方式失败，记录错误并尝试原生SQL方式
                        console.error('模型创建方式失败:', modelError);
                        console.error('错误详情:', formatErrorDetails(modelError));

                        // 尝试方式2: 直接使用原生SQL，手动处理ID
                        console.log('尝试使用原生SQL创建用户...');

                        // 获取下一个ID值
                        const [maxIdResult] = await sequelize.query(
                            `SELECT ISNULL(MAX(用户ID), 0) + 1 as nextId FROM UserAccount`,
                            { type: sequelize.QueryTypes.SELECT, transaction: t }
                        );

                        const nextUserId = maxIdResult.nextId;
                        console.log('下一个用户ID:', nextUserId);

                        // 直接执行插入
                        await sequelize.query(
                            `INSERT INTO UserAccount (用户ID, 用户名, 密码, 电子邮箱, 身份)
                             VALUES (:id, :username, :password, :email, :role)`,
                            {
                                replacements: {
                                    id: nextUserId,
                                    username: 用户名,
                                    password: 密码,
                                    email: 电子邮箱,
                                    role: '客户'
                                },
                                type: sequelize.QueryTypes.INSERT,
                                transaction: t
                            }
                        );

                        // 获取新创建的用户
                        const [newUser] = await sequelize.query(
                            `SELECT * FROM UserAccount WHERE 用户ID = :id`,
                            {
                                replacements: { id: nextUserId },
                                type: sequelize.QueryTypes.SELECT,
                                transaction: t
                            }
                        );

                        console.log('创建用户账户成功(SQL方式):', newUser);

                        // 获取下一个客户ID
                        const [maxCustomerIdResult] = await sequelize.query(
                            `SELECT ISNULL(MAX(客户ID), 0) + 1 as nextId FROM Customer`,
                            { type: sequelize.QueryTypes.SELECT, transaction: t }
                        );

                        const nextCustomerId = maxCustomerIdResult.nextId;
                        console.log('下一个客户ID:', nextCustomerId);

                        // 创建客户
                        await sequelize.query(
                            `INSERT INTO Customer (客户ID, 姓名, 联系电话, 电子邮箱, 地址, 会员等级)
                             VALUES (:id, :name, :phone, :email, :address, :level)`,
                            {
                                replacements: {
                                    id: nextCustomerId,
                                    name: 姓名,
                                    phone: 联系电话,
                                    email: 电子邮箱,
                                    address: 地址,
                                    level: '普通'
                                },
                                type: sequelize.QueryTypes.INSERT,
                                transaction: t
                            }
                        );

                        // 获取新创建的客户
                        const [newCustomer] = await sequelize.query(
                            `SELECT * FROM Customer WHERE 客户ID = :id`,
                            {
                                replacements: { id: nextCustomerId },
                                type: sequelize.QueryTypes.SELECT,
                                transaction: t
                            }
                        );

                        console.log('创建客户信息成功(SQL方式):', newCustomer);

                        return { newUser, newCustomer };
                    }
                });

                // 注册成功，返回用户信息（不包含密码）
                const userInfo = {
                    用户ID: result.newUser.用户ID,
                    用户名: result.newUser.用户名,
                    电子邮箱: result.newUser.电子邮箱,
                    身份: result.newUser.身份,
                    客户ID: result.newCustomer.客户ID
                };

                console.log('注册成功，返回用户信息:', userInfo);
                console.log('=== 注册请求结束 ===');

                res.status(201).json({
                    message: '注册成功',
                    user: userInfo
                });
            } catch (transactionError) {
                console.error('事务执行过程中出错:', transactionError);
                console.error('错误堆栈:', transactionError.stack);
                // 使用全局函数
                console.error('错误详情:', formatErrorDetails(transactionError));

                // 提供更具体的错误消息
                let errorMessage = '注册失败: 数据库事务执行错误';

                if (transactionError.name === 'SequelizeUniqueConstraintError') {
                    errorMessage = '注册失败: 用户名或邮箱已被使用';
                    console.log(errorMessage);
                    return res.status(400).json({ error: errorMessage });
                } else if (transactionError.name === 'SequelizeForeignKeyConstraintError') {
                    errorMessage = '注册失败: 外键约束错误';
                    console.log(errorMessage);
                    return res.status(400).json({ error: errorMessage });
                } else if (transactionError.name === 'SequelizeValidationError') {
                    errorMessage = '注册失败: 数据验证错误';
                    console.log(errorMessage);
                    return res.status(400).json({ error: errorMessage });
                } else if (transactionError.parent && transactionError.parent.code === 'EREQUEST') {
                    errorMessage = `注册失败: 数据库请求错误 - ${transactionError.parent.message}`;
                    console.log(errorMessage);
                    return res.status(400).json({ error: errorMessage });
                }

                throw transactionError;
            }
        } catch (error) {
            console.error('注册过程发生错误:', error);
            console.error('错误堆栈:', error.stack);
            // 使用全局函数
            console.error('错误详情:', formatErrorDetails(error));

            let errorMessage = '注册失败: 服务器内部错误';

            if (error.name === 'SequelizeConnectionError' || error.name === 'SequelizeConnectionRefusedError') {
                errorMessage = '注册失败: 无法连接到数据库';
            } else if (error.parent && error.parent.code === 'EREQUEST') {
                errorMessage = `注册失败: 数据库字段错误 - ${error.parent.message}`;
            }

            res.status(500).json({
                error: errorMessage,
                details: error.message
            });
        }
    }

    // 通过用户ID获取客户信息
    async getCustomerByUserId(req, res) {
        try {
            const userId = req.params.userId;
            console.log('获取用户ID对应的客户信息:', userId);

            // 首先查询用户账户
            const user = await UserAccount.findByPk(userId);

            if (!user) {
                return res.status(404).json({
                    error: '用户不存在'
                });
            }

            // 使用用户的电子邮箱查找对应的客户
            const customer = await Customer.findOne({
                where: {
                    电子邮箱: user.电子邮箱
                }
            });

            if (!customer) {
                return res.status(404).json({
                    error: '未找到关联的客户信息'
                });
            }

            res.status(200).json({
                message: '获取客户成功',
                data: customer
            });
        } catch (error) {
            console.error('获取客户信息失败:', error);
            res.status(500).json({
                error: '获取客户信息失败',
                details: error.message
            });
        }
    }

    // 获取库存日志列表
    async getStockLogs(req, res) {
        try {
            console.log('=== 获取库存日志列表 ===');
            console.log('请求参数:', req.query);

            const {
                page = 1,
                limit = 10,
                商品ID,
                变更类型,
                startDate,
                endDate
            } = req.query;

            const offset = (page - 1) * limit;
            const where = {};

            // 按商品ID筛选
            if (商品ID) {
                where.商品ID = parseInt(商品ID);
            }

            // 按变更类型筛选
            if (变更类型) {
                where.变更类型 = 变更类型;
            }

            // 按时间范围筛选
            if (startDate && endDate) {
                const startStr = startDate.split('T')[0] + ' 00:00:00';
                const endStr = endDate.split('T')[0] + ' 23:59:59';

                where.变更时间 = {
                    [Op.gte]: sequelize.literal(`'${startStr}'`),
                    [Op.lte]: sequelize.literal(`'${endStr}'`)
                };
            }

            console.log('查询条件:', where);

            // 查询总数
            const count = await StockLog.count({ where });
            console.log('总记录数:', count);

            // 查询日志列表
            const logs = await StockLog.findAll({
                where,
                include: [{
                    model: Product,
                    as: 'Product',
                    attributes: ['商品ID', '名称', '品牌', '库存量']
                }],
                order: [['变更时间', 'DESC']],
                limit: parseInt(limit),
                offset: parseInt(offset)
            });

            console.log('查询到的日志数量:', logs.length);

            res.status(200).json({
                message: '获取库存日志成功',
                data: logs,
                pagination: {
                    total: count,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(count / limit)
                }
            });
        } catch (error) {
            console.error('=== 获取库存日志失败 ===');
            console.error('错误类型:', error.name);
            console.error('错误消息:', error.message);
            console.error('错误堆栈:', error.stack);

            res.status(500).json({
                error: '获取库存日志失败',
                details: error.message,
                type: error.name
            });
        }
    }

    // 创建库存日志
    async createStockLog(req, res) {
        try {
            console.log('=== 创建库存日志 ===');
            console.log('请求体:', req.body);

            const { 商品ID, 变更数量, 变更类型, 操作人, 备注 } = req.body;

            // 验证必要参数
            if (!商品ID || 变更数量 === undefined || !变更类型 || !操作人) {
                console.log('错误: 缺少必要参数');
                return res.status(400).json({
                    error: '创建库存日志失败',
                    details: '缺少必要参数'
                });
            }

            // 验证商品是否存在
            const product = await Product.findByPk(商品ID);
            if (!product) {
                console.log('错误: 商品不存在，ID=', 商品ID);
                return res.status(404).json({
                    error: '创建库存日志失败',
                    details: '商品不存在'
                });
            }

            // 创建库存日志
            const log = await StockLog.create({
                商品ID: parseInt(商品ID),
                变更数量: parseInt(变更数量),
                变更类型,
                操作人,
                备注: 备注 || ''
            });

            console.log('库存日志创建成功:', log.变更ID);

            // 获取完整的日志信息（包含商品信息）
            const completeLog = await StockLog.findByPk(log.变更ID, {
                include: [{
                    model: Product,
                    as: 'Product',
                    attributes: ['商品ID', '名称', '品牌', '库存量']
                }]
            });

            res.status(201).json({
                message: '库存日志创建成功',
                data: completeLog
            });
        } catch (error) {
            console.error('=== 创建库存日志失败 ===');
            console.error('错误类型:', error.name);
            console.error('错误消息:', error.message);
            console.error('错误堆栈:', error.stack);

            res.status(500).json({
                error: '创建库存日志失败',
                details: error.message,
                type: error.name
            });
        }
    }
}

// 创建控制器实例并导出
const controller = new Controller(database);
module.exports = controller;