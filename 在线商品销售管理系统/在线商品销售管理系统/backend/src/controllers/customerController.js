const Customer = require('../models/Customer');

class CustomerController {
    // 获取客户信息（包含地址）
    async getProfile(req, res) {
        try {
            const { customerId } = req.query;

            // 验证客户ID
            if (!customerId) {
                return res.status(400).json({
                    error: '获取客户信息失败',
                    details: '缺少客户ID'
                });
            }

            // 查询客户信息
            const customer = await Customer.findByPk(parseInt(customerId));

            if (!customer) {
                return res.status(404).json({
                    error: '获取客户信息失败',
                    details: '客户不存在'
                });
            }

            // 返回客户完整信息
            const customerData = customer.toJSON();

            res.status(200).json({
                message: '获取客户信息成功',
                data: {
                    客户ID: customerData.客户ID,
                    姓名: customerData.姓名 || '',
                    联系电话: customerData.联系电话 || '',
                    电子邮箱: customerData.电子邮箱 || '',
                    地址: customerData.地址 || '',
                    会员等级: customerData.会员等级 || '普通'
                }
            });
        } catch (error) {
            console.error('获取客户信息失败:', error);
            res.status(500).json({
                error: '获取客户信息失败',
                details: error.message
            });
        }
    }

    // 更新客户信息（包含地址）
    async updateProfile(req, res) {
        try {
            const { customerId, 姓名, 联系电话, 地址 } = req.body;

            // 验证客户ID
            if (!customerId) {
                return res.status(400).json({
                    error: '更新客户信息失败',
                    details: '缺少客户ID'
                });
            }

            // 查询客户
            const customer = await Customer.findByPk(parseInt(customerId));

            if (!customer) {
                return res.status(404).json({
                    error: '更新客户信息失败',
                    details: '客户不存在'
                });
            }

            // 准备更新数据
            const updateData = {};

            // 验证并添加姓名
            if (姓名 !== undefined) {
                if (typeof 姓名 !== 'string' || 姓名.trim().length === 0) {
                    return res.status(400).json({
                        error: '更新客户信息失败',
                        details: '姓名不能为空'
                    });
                }
                if (姓名.length > 50) {
                    return res.status(400).json({
                        error: '更新客户信息失败',
                        details: '姓名长度不能超过50个字符'
                    });
                }
                updateData.姓名 = 姓名.trim();
            }

            // 验证并添加联系电话
            if (联系电话 !== undefined) {
                if (联系电话 && typeof 联系电话 === 'string') {
                    // 验证电话格式（中国手机号或固定电话）
                    const phoneRegex = /^1[3-9]\d{9}$|^0\d{2,3}-?\d{7,8}$/;
                    if (!phoneRegex.test(联系电话.replace(/\s/g, ''))) {
                        return res.status(400).json({
                            error: '更新客户信息失败',
                            details: '联系电话格式不正确'
                        });
                    }
                    if (联系电话.length > 20) {
                        return res.status(400).json({
                            error: '更新客户信息失败',
                            details: '联系电话长度不能超过20个字符'
                        });
                    }
                    updateData.联系电话 = 联系电话.trim();
                }
            }

            // 验证并添加地址
            if (地址 !== undefined) {
                if (地址 && typeof 地址 === 'string') {
                    if (地址.length > 255) {
                        return res.status(400).json({
                            error: '更新客户信息失败',
                            details: '地址长度不能超过255个字符'
                        });
                    }
                    updateData.地址 = 地址.trim();
                }
            }

            // 如果没有任何更新数据
            if (Object.keys(updateData).length === 0) {
                return res.status(400).json({
                    error: '更新客户信息失败',
                    details: '没有提供需要更新的数据'
                });
            }

            // 更新客户信息
            await customer.update(updateData);

            // 获取更新后的客户信息
            const updatedCustomer = await Customer.findByPk(parseInt(customerId));
            const customerData = updatedCustomer.toJSON();

            res.status(200).json({
                message: '更新成功',
                data: {
                    客户ID: customerData.客户ID,
                    姓名: customerData.姓名 || '',
                    联系电话: customerData.联系电话 || '',
                    电子邮箱: customerData.电子邮箱 || '',
                    地址: customerData.地址 || '',
                    会员等级: customerData.会员等级 || '普通'
                }
            });
        } catch (error) {
            console.error('更新客户信息失败:', error);
            res.status(500).json({
                error: '更新客户信息失败',
                details: error.message
            });
        }
    }
}

module.exports = new CustomerController();
