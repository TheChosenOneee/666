-- 主迁移脚本 - 按顺序执行所有数据库迁移
-- 用于购物车和系统增强功能

USE SportingGoodsDB;
GO

PRINT '========================================';
PRINT '开始执行数据库迁移';
PRINT '========================================';
PRINT '';

-- 001: 创建购物车表
PRINT '执行迁移 001: 创建购物车表';
PRINT '----------------------------------------';

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'ShoppingCart')
BEGIN
    CREATE TABLE ShoppingCart (
        购物车ID INT PRIMARY KEY IDENTITY(1,1),
        客户ID INT NOT NULL,
        商品ID INT NOT NULL,
        数量 INT NOT NULL DEFAULT 1,
        添加时间 DATETIME NOT NULL DEFAULT GETDATE(),
        更新时间 DATETIME NOT NULL DEFAULT GETDATE(),
        CONSTRAINT FK_Cart_Customer FOREIGN KEY (客户ID) REFERENCES Customer(客户ID) ON DELETE CASCADE,
        CONSTRAINT FK_Cart_Product FOREIGN KEY (商品ID) REFERENCES Product(商品ID) ON DELETE CASCADE,
        CONSTRAINT UQ_Cart_Customer_Product UNIQUE(客户ID, 商品ID),
        CONSTRAINT CK_Cart_Quantity CHECK (数量 > 0)
    );

    CREATE INDEX idx_cart_customer ON ShoppingCart(客户ID);
    CREATE INDEX idx_cart_product ON ShoppingCart(商品ID);

    PRINT '✓ 购物车表创建成功';
END
ELSE
BEGIN
    PRINT '✓ 购物车表已存在，跳过';
END
PRINT '';

-- 002: 创建商品评价表
PRINT '执行迁移 002: 创建商品评价表';
PRINT '----------------------------------------';

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'ProductReview')
BEGIN
    CREATE TABLE ProductReview (
        评价ID INT PRIMARY KEY IDENTITY(1,1),
        商品ID INT NOT NULL,
        客户ID INT NOT NULL,
        订单ID INT NOT NULL,
        评分 INT NOT NULL,
        评价内容 NVARCHAR(500),
        评价时间 DATETIME NOT NULL DEFAULT GETDATE(),
        CONSTRAINT FK_Review_Product FOREIGN KEY (商品ID) REFERENCES Product(商品ID) ON DELETE CASCADE,
        CONSTRAINT FK_Review_Customer FOREIGN KEY (客户ID) REFERENCES Customer(客户ID) ON DELETE CASCADE,
        CONSTRAINT FK_Review_Order FOREIGN KEY (订单ID) REFERENCES SalesOrder(订单ID) ON DELETE CASCADE,
        CONSTRAINT UQ_Review_Order_Product UNIQUE(订单ID, 商品ID),
        CONSTRAINT CK_Review_Rating CHECK (评分 BETWEEN 1 AND 5)
    );

    CREATE INDEX idx_review_product ON ProductReview(商品ID);
    CREATE INDEX idx_review_customer ON ProductReview(客户ID);
    CREATE INDEX idx_review_order ON ProductReview(订单ID);

    PRINT '✓ 商品评价表创建成功';
END
ELSE
BEGIN
    PRINT '✓ 商品评价表已存在，跳过';
END
PRINT '';

-- 003: 修改订单表结构
PRINT '执行迁移 003: 修改订单表结构';
PRINT '----------------------------------------';

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('SalesOrder') AND name = '订单金额')
BEGIN
    ALTER TABLE SalesOrder ADD 订单金额 DECIMAL(10,2);
    PRINT '✓ 订单金额字段添加成功';
END
ELSE
BEGIN
    PRINT '✓ 订单金额字段已存在';
END

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('SalesOrder') AND name = '收货人')
BEGIN
    ALTER TABLE SalesOrder ADD 收货人 NVARCHAR(50);
    PRINT '✓ 收货人字段添加成功';
END
ELSE
BEGIN
    PRINT '✓ 收货人字段已存在';
END

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('SalesOrder') AND name = '联系电话')
BEGIN
    ALTER TABLE SalesOrder ADD 联系电话 NVARCHAR(20);
    PRINT '✓ 联系电话字段添加成功';
END
ELSE
BEGIN
    PRINT '✓ 联系电话字段已存在';
END

IF EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('SalesOrder') AND name = '配送地址')
BEGIN
    PRINT '✓ 配送地址字段验证通过';
END
ELSE
BEGIN
    PRINT '⚠ 警告：配送地址字段不存在';
END
PRINT '';

-- 004: 修改商品表结构
PRINT '执行迁移 004: 修改商品表结构';
PRINT '----------------------------------------';

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Product') AND name = '库存预警阈值')
BEGIN
    ALTER TABLE Product ADD 库存预警阈值 INT NOT NULL DEFAULT 10;
    PRINT '✓ 库存预警阈值字段添加成功';
END
ELSE
BEGIN
    PRINT '✓ 库存预警阈值字段已存在';
END

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Product') AND name = '销量')
BEGIN
    ALTER TABLE Product ADD 销量 INT NOT NULL DEFAULT 0;
    PRINT '✓ 销量字段添加成功';
END
ELSE
BEGIN
    PRINT '✓ 销量字段已存在';
END
PRINT '';

-- 005: 创建数据库视图
PRINT '执行迁移 005: 创建数据库视图';
PRINT '----------------------------------------';

IF OBJECT_ID('vw_ProductWithReviewStats', 'V') IS NOT NULL
BEGIN
    DROP VIEW vw_ProductWithReviewStats;
    PRINT '✓ 已删除旧的商品评分统计视图';
END

EXEC('
CREATE VIEW vw_ProductWithReviewStats AS
SELECT 
    p.商品ID,
    p.名称,
    p.分类,
    p.品牌,
    p.售价,
    p.库存量,
    p.条形码,
    p.状态,
    p.上市日期,
    p.库存预警阈值,
    p.销量,
    ISNULL(AVG(CAST(r.评分 AS DECIMAL(3,2))), 0) AS 平均评分,
    COUNT(r.评价ID) AS 评价数量
FROM Product p
LEFT JOIN ProductReview r ON p.商品ID = r.商品ID
GROUP BY 
    p.商品ID, 
    p.名称, 
    p.分类, 
    p.品牌, 
    p.售价, 
    p.库存量, 
    p.条形码, 
    p.状态, 
    p.上市日期, 
    p.库存预警阈值, 
    p.销量
');

PRINT '✓ 商品评分统计视图创建成功';
PRINT '';

-- 006: 数据初始化
PRINT '执行迁移 006: 数据初始化';
PRINT '----------------------------------------';

DECLARE @ProductCount INT;
DECLARE @OrderCount INT;

UPDATE Product 
SET 库存预警阈值 = 10 
WHERE 库存预警阈值 IS NULL;
SET @ProductCount = @@ROWCOUNT;
PRINT '✓ 已为 ' + CAST(@ProductCount AS NVARCHAR(10)) + ' 个商品设置默认库存预警阈值';

UPDATE Product 
SET 销量 = 0 
WHERE 销量 IS NULL;
SET @ProductCount = @@ROWCOUNT;
PRINT '✓ 已为 ' + CAST(@ProductCount AS NVARCHAR(10)) + ' 个商品初始化销量';

UPDATE o
SET 
    o.收货人 = c.姓名,
    o.联系电话 = c.联系电话,
    o.配送地址 = ISNULL(o.配送地址, c.地址)
FROM SalesOrder o
INNER JOIN Customer c ON o.客户ID = c.客户ID
WHERE o.收货人 IS NULL OR o.联系电话 IS NULL;
SET @OrderCount = @@ROWCOUNT;
PRINT '✓ 已为 ' + CAST(@OrderCount AS NVARCHAR(10)) + ' 个订单补充地址快照';

PRINT '';
PRINT '========================================';
PRINT '数据库迁移完成！';
PRINT '========================================';
