-- Migration: Add Performance Indexes
-- Description: Add indexes to improve query performance for frequently accessed columns
-- Date: 2025-01-15

USE SportingGoodsDB;
GO

-- ============================================
-- Shopping Cart Indexes
-- ============================================

-- Index for customer cart queries (most common operation)
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_shoppingcart_customer' AND object_id = OBJECT_ID('ShoppingCart'))
BEGIN
    CREATE INDEX idx_shoppingcart_customer ON ShoppingCart(客户ID);
    PRINT 'Created index: idx_shoppingcart_customer';
END
ELSE
    PRINT 'Index idx_shoppingcart_customer already exists';
GO

-- Index for product lookup in cart
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_shoppingcart_product' AND object_id = OBJECT_ID('ShoppingCart'))
BEGIN
    CREATE INDEX idx_shoppingcart_product ON ShoppingCart(商品ID);
    PRINT 'Created index: idx_shoppingcart_product';
END
ELSE
    PRINT 'Index idx_shoppingcart_product already exists';
GO

-- ============================================
-- Sales Order Indexes
-- ============================================

-- Index for customer order queries
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_salesorder_customer' AND object_id = OBJECT_ID('SalesOrder'))
BEGIN
    CREATE INDEX idx_salesorder_customer ON SalesOrder(客户ID);
    PRINT 'Created index: idx_salesorder_customer';
END
ELSE
    PRINT 'Index idx_salesorder_customer already exists';
GO

-- Index for order status filtering
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_salesorder_status' AND object_id = OBJECT_ID('SalesOrder'))
BEGIN
    CREATE INDEX idx_salesorder_status ON SalesOrder(订单状态);
    PRINT 'Created index: idx_salesorder_status';
END
ELSE
    PRINT 'Index idx_salesorder_status already exists';
GO

-- Composite index for customer + status queries (common in order list)
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_salesorder_customer_status' AND object_id = OBJECT_ID('SalesOrder'))
BEGIN
    CREATE INDEX idx_salesorder_customer_status ON SalesOrder(客户ID, 订单状态);
    PRINT 'Created index: idx_salesorder_customer_status';
END
ELSE
    PRINT 'Index idx_salesorder_customer_status already exists';
GO

-- Index for order date range queries
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_salesorder_date' AND object_id = OBJECT_ID('SalesOrder'))
BEGIN
    CREATE INDEX idx_salesorder_date ON SalesOrder(订单日期);
    PRINT 'Created index: idx_salesorder_date';
END
ELSE
    PRINT 'Index idx_salesorder_date already exists';
GO

-- ============================================
-- Order Detail Indexes
-- ============================================

-- Index for order detail lookup
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_orderdetail_order' AND object_id = OBJECT_ID('OrderDetail'))
BEGIN
    CREATE INDEX idx_orderdetail_order ON OrderDetail(订单ID);
    PRINT 'Created index: idx_orderdetail_order';
END
ELSE
    PRINT 'Index idx_orderdetail_order already exists';
GO

-- Index for product sales analysis
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_orderdetail_product' AND object_id = OBJECT_ID('OrderDetail'))
BEGIN
    CREATE INDEX idx_orderdetail_product ON OrderDetail(商品ID);
    PRINT 'Created index: idx_orderdetail_product';
END
ELSE
    PRINT 'Index idx_orderdetail_product already exists';
GO

-- ============================================
-- Product Indexes
-- ============================================

-- Index for product status filtering
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_product_status' AND object_id = OBJECT_ID('Product'))
BEGIN
    CREATE INDEX idx_product_status ON Product(状态);
    PRINT 'Created index: idx_product_status';
END
ELSE
    PRINT 'Index idx_product_status already exists';
GO

-- Index for category filtering
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_product_category' AND object_id = OBJECT_ID('Product'))
BEGIN
    CREATE INDEX idx_product_category ON Product(分类);
    PRINT 'Created index: idx_product_category';
END
ELSE
    PRINT 'Index idx_product_category already exists';
GO

-- Index for low stock queries
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_product_stock' AND object_id = OBJECT_ID('Product'))
BEGIN
    CREATE INDEX idx_product_stock ON Product(库存量);
    PRINT 'Created index: idx_product_stock';
END
ELSE
    PRINT 'Index idx_product_stock already exists';
GO

-- Composite index for low stock alert queries
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_product_stock_threshold' AND object_id = OBJECT_ID('Product'))
BEGIN
    CREATE INDEX idx_product_stock_threshold ON Product(库存量, 库存预警阈值) INCLUDE (名称, 状态);
    PRINT 'Created index: idx_product_stock_threshold';
END
ELSE
    PRINT 'Index idx_product_stock_threshold already exists';
GO

-- Index for sales ranking queries
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_product_sales' AND object_id = OBJECT_ID('Product'))
BEGIN
    CREATE INDEX idx_product_sales ON Product(销量 DESC);
    PRINT 'Created index: idx_product_sales';
END
ELSE
    PRINT 'Index idx_product_sales already exists';
GO

-- ============================================
-- Product Review Indexes
-- ============================================

-- Index for product review queries
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_productreview_product' AND object_id = OBJECT_ID('ProductReview'))
BEGIN
    CREATE INDEX idx_productreview_product ON ProductReview(商品ID);
    PRINT 'Created index: idx_productreview_product';
END
ELSE
    PRINT 'Index idx_productreview_product already exists';
GO

-- Index for customer review queries
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_productreview_customer' AND object_id = OBJECT_ID('ProductReview'))
BEGIN
    CREATE INDEX idx_productreview_customer ON ProductReview(客户ID);
    PRINT 'Created index: idx_productreview_customer';
END
ELSE
    PRINT 'Index idx_productreview_customer already exists';
GO

-- Index for order review lookup
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_productreview_order' AND object_id = OBJECT_ID('ProductReview'))
BEGIN
    CREATE INDEX idx_productreview_order ON ProductReview(订单ID);
    PRINT 'Created index: idx_productreview_order';
END
ELSE
    PRINT 'Index idx_productreview_order already exists';
GO

-- Index for review date sorting
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_productreview_date' AND object_id = OBJECT_ID('ProductReview'))
BEGIN
    CREATE INDEX idx_productreview_date ON ProductReview(评价时间 DESC);
    PRINT 'Created index: idx_productreview_date';
END
ELSE
    PRINT 'Index idx_productreview_date already exists';
GO

-- ============================================
-- Stock Log Indexes
-- ============================================

-- Index for product stock history
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_stocklog_product' AND object_id = OBJECT_ID('StockLog'))
BEGIN
    CREATE INDEX idx_stocklog_product ON StockLog(商品ID);
    PRINT 'Created index: idx_stocklog_product';
END
ELSE
    PRINT 'Index idx_stocklog_product already exists';
GO

-- Index for log type filtering
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_stocklog_type' AND object_id = OBJECT_ID('StockLog'))
BEGIN
    CREATE INDEX idx_stocklog_type ON StockLog(变更类型);
    PRINT 'Created index: idx_stocklog_type';
END
ELSE
    PRINT 'Index idx_stocklog_type already exists';
GO

-- Index for date range queries
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_stocklog_date' AND object_id = OBJECT_ID('StockLog'))
BEGIN
    CREATE INDEX idx_stocklog_date ON StockLog(变更时间 DESC);
    PRINT 'Created index: idx_stocklog_date';
END
ELSE
    PRINT 'Index idx_stocklog_date already exists';
GO

-- ============================================
-- Customer Indexes
-- ============================================

-- Index for customer email lookup (login)
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_customer_email' AND object_id = OBJECT_ID('Customer'))
BEGIN
    CREATE INDEX idx_customer_email ON Customer(电子邮箱);
    PRINT 'Created index: idx_customer_email';
END
ELSE
    PRINT 'Index idx_customer_email already exists';
GO

-- Index for customer membership level
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'idx_customer_level' AND object_id = OBJECT_ID('Customer'))
BEGIN
    CREATE INDEX idx_customer_level ON Customer(会员等级);
    PRINT 'Created index: idx_customer_level';
END
ELSE
    PRINT 'Index idx_customer_level already exists';
GO

PRINT '';
PRINT '========================================';
PRINT 'Performance indexes migration completed';
PRINT '========================================';
GO
