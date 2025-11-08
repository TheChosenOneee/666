const { ProductReview } = require('../models/ProductReview');
const { Product } = require('../models/Product');
const Customer = require('../models/Customer');
const { SalesOrder } = require('../models/SalesOrder');
const { Op } = require('sequelize');
const sequelize = require('../config/database');

// 设置模型关联
ProductReview.belongsTo(Product, { foreignKey: '商品ID' });
ProductReview.belongsTo(Customer, { foreignKey: '客户ID' });
ProductReview.belongsTo(SalesOrder, { foreignKey: '订单ID' });
Product.hasMany(ProductReview, { foreignKey: '商品ID' });
Customer.hasMany(ProductReview, { foreignKey: '客户ID' });
SalesOrder.hasMany(ProductReview, { foreignKey: '订单ID' });

class ReviewController {
    // 提交评价
    async createReview(req, res) {
        try {
            const { 订单ID, 商品ID, 客户ID, 评分, 评价内容 } = req.body;

            // 验证必要参数
            if (!订单ID || !商品ID || !客户ID || !评分) {
                return res.status(400).json({
                    error: '提交评价失败',
                    details: '缺少必要参数'
                });
            }

            // 验证评分范围
            if (评分 < 1 || 评分 > 5) {
                return res.status(400).json({
                    error: '提交评价失败',
                    details: '评分必须在1-5之间'
                });
            }

            // 验证订单是否存在
            const order = await SalesOrder.findByPk(订单ID);
            if (!order) {
                return res.status(404).json({
                    error: '提交评价失败',
                    details: '订单不存在'
                });
            }

            // 验证订单状态为"已完成"
            if (order.订单状态 !== '已完成') {
                return res.status(400).json({
                    error: '提交评价失败',
                    details: `只有已完成的订单才能评价，当前订单状态：${order.订单状态}`
                });
            }

            // 验证订单是否属于该客户
            if (order.客户ID !== 客户ID) {
                return res.status(403).json({
                    error: '提交评价失败',
                    details: '无权评价此订单'
                });
            }

            // 验证商品是否存在
            const product = await Product.findByPk(商品ID);
            if (!product) {
                return res.status(404).json({
                    error: '提交评价失败',
                    details: '商品不存在'
                });
            }

            // 验证客户未重复评价
            const existingReview = await ProductReview.findOne({
                where: {
                    订单ID: 订单ID,
                    商品ID: 商品ID
                }
            });

            if (existingReview) {
                return res.status(400).json({
                    error: '提交评价失败',
                    details: '您已经评价过该商品'
                });
            }

            // 创建评价
            const review = await ProductReview.create({
                订单ID,
                商品ID,
                客户ID,
                评分,
                评价内容: 评价内容 || null
            });

            // 获取完整的评价信息
            const completeReview = await ProductReview.findByPk(review.评价ID, {
                include: [
                    {
                        model: Product,
                        attributes: ['商品ID', '名称']
                    },
                    {
                        model: Customer,
                        attributes: ['客户ID', '姓名']
                    }
                ]
            });

            res.status(201).json({
                message: '评价提交成功',
                data: completeReview
            });
        } catch (error) {
            console.error('提交评价失败:', error);
            res.status(500).json({
                error: '提交评价失败',
                details: error.message
            });
        }
    }

    // 获取评价列表
    async getReviews(req, res) {
        try {
            const { 商品ID, 评分, page = 1, limit = 10 } = req.query;

            console.log('收到查询参数:', { 商品ID, 评分, page, limit });

            // 构建查询条件
            const whereClause = {};
            if (商品ID) {
                whereClause.商品ID = 商品ID;
            }
            if (评分) {
                whereClause.评分 = parseInt(评分);
            }

            console.log('查询条件:', whereClause);

            // 计算分页
            const offset = (parseInt(page) - 1) * parseInt(limit);

            // 查询评价列表
            const { count, rows } = await ProductReview.findAndCountAll({
                where: whereClause,
                include: [
                    {
                        model: Customer,
                        attributes: ['客户ID', '姓名']
                    },
                    {
                        model: Product,
                        attributes: ['商品ID', '名称']
                    }
                ],
                order: [['评价时间', 'DESC']],
                limit: parseInt(limit),
                offset: offset
            });

            // 计算平均评分（如果指定了商品ID）
            let averageRating = 0;
            if (商品ID && count > 0) {
                const allReviews = await ProductReview.findAll({
                    where: { 商品ID: 商品ID },
                    attributes: ['评分']
                });
                const sum = allReviews.reduce((acc, review) => acc + review.评分, 0);
                averageRating = Number((sum / allReviews.length).toFixed(1));
            }

            res.status(200).json({
                message: '获取评价列表成功',
                data: rows,
                pagination: {
                    total: count,
                    page: parseInt(page),
                    limit: parseInt(limit),
                    totalPages: Math.ceil(count / parseInt(limit))
                },
                averageRating: averageRating
            });
        } catch (error) {
            console.error('获取评价列表失败:', error);
            res.status(500).json({
                error: '获取评价列表失败',
                details: error.message
            });
        }
    }

    // 删除评价（管理员）
    async deleteReview(req, res) {
        try {
            const reviewId = req.params.id;
            const { userRole } = req.body; // 从请求体中获取用户角色

            // 验证管理员权限
            if (userRole !== '管理') {
                return res.status(403).json({
                    error: '删除评价失败',
                    details: '权限不足，只有管理员可以删除评价'
                });
            }

            // 查找评价
            const review = await ProductReview.findByPk(reviewId);
            if (!review) {
                return res.status(404).json({
                    error: '删除评价失败',
                    details: '评价不存在'
                });
            }

            // 删除评价
            await review.destroy();

            res.status(200).json({
                message: '评价删除成功',
                id: reviewId
            });
        } catch (error) {
            console.error('删除评价失败:', error);
            res.status(500).json({
                error: '删除评价失败',
                details: error.message
            });
        }
    }
}

module.exports = new ReviewController();
