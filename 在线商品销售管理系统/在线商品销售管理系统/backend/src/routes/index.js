const express = require('express');
const router = express.Router();
const controller = require('../controllers/index');
const cartController = require('../controllers/cartController');
const reviewController = require('../controllers/reviewController');
const statisticsController = require('../controllers/statisticsController');
const customerController = require('../controllers/customerController');

// 购物车相关路由
router.get('/cart', cartController.getCart);
router.post('/cart', cartController.addToCart);
router.put('/cart/item', cartController.updateCartItem);
router.delete('/cart/item', cartController.deleteCartItem);
router.delete('/cart/clear', cartController.clearCart);
router.post('/cart/checkout', cartController.checkout);

// 简单测试路由
router.get('/simple-test', (req, res) => {
    console.log('简单测试路由被调用');
    res.json({ message: '简单测试成功', query: req.query });
});

// 订单相关路由
router.post('/orders', controller.createOrder);
router.get('/orders', controller.getOrders);
router.get('/orders/:id', controller.getOrderById);
router.put('/orders/:id', controller.updateOrder);
router.delete('/orders/:id', controller.deleteOrder);

// 测试路由
router.get('/test', controller.testMethod);
router.get('/test-orders', controller.testOrders);
router.get('/debug-orders', controller.debugOrders);

// 客户订单相关路由
router.get('/customer/orders', controller.getCustomerOrders);
router.get('/customer/orders/:id', controller.getCustomerOrderById);
router.put('/customer/orders/:id/cancel', controller.cancelOrder);

// 客户信息相关路由
router.get('/customer/profile', customerController.getProfile);
router.put('/customer/profile', customerController.updateProfile);

// 客户相关路由
router.get('/customers', controller.getCustomers);
router.get('/customers/check-id/:id', controller.checkCustomerIdExists);
router.get('/customers/by-user/:userId', controller.getCustomerByUserId);
router.get('/customers/:id', controller.getCustomerById);
router.put('/customers/:id', controller.updateCustomer);
router.delete('/customers/:id', controller.deleteCustomer);
router.post('/customers/bulk-delete', controller.bulkDeleteCustomers);

// 商品相关路由
router.post('/products', controller.createProduct);
router.get('/products', controller.getProducts);
router.get('/products/check-id/:id', controller.checkProductIdExists);
router.post('/products/upload-image', controller.uploadProductImage);
router.get('/products/:id', controller.getProductById);
router.put('/products/:id', controller.updateProduct);
router.delete('/products/:id', controller.deleteProduct);

// 操作日志相关路由
router.get('/stock-logs', controller.getStockLogs);
router.post('/stock-logs', controller.createStockLog);

// 商品评价相关路由
router.post('/reviews', reviewController.createReview);
router.get('/reviews', reviewController.getReviews);
router.delete('/reviews/:id', reviewController.deleteReview);

// 数据统计相关路由
router.get('/statistics/dashboard', statisticsController.getDashboard);
router.get('/statistics/sales-trend', statisticsController.getSalesTrend);
router.get('/statistics/top-products', statisticsController.getTopProducts);

// 用户认证相关路由
router.post('/auth/login', controller.login);
router.post('/auth/register', controller.register);

module.exports = router;