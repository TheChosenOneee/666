-- 数据初始化脚本
-- 需求: 10.3

-- 为现有商品设置默认库存预警阈值
UPDATE Product 
SET 库存预警阈值 = 10 
WHERE 库存预警阈值 IS NULL;

PRINT '已为 ' + CAST(@@ROWCOUNT AS NVARCHAR(10)) + ' 个商品设置默认库存预警阈值';

-- 为现有商品初始化销量为0
UPDATE Product 
SET 销量 = 0 
WHERE 销量 IS NULL;

PRINT '已为 ' + CAST(@@ROWCOUNT AS NVARCHAR(10)) + ' 个商品初始化销量';

-- 为现有订单补充地址快照（从Customer表获取）
UPDATE o
SET 
    o.收货人 = c.姓名,
    o.联系电话 = c.联系电话,
    o.配送地址 = ISNULL(o.配送地址, c.地址)
FROM SalesOrder o
INNER JOIN Customer c ON o.客户ID = c.客户ID
WHERE o.收货人 IS NULL OR o.联系电话 IS NULL;

PRINT '已为 ' + CAST(@@ROWCOUNT AS NVARCHAR(10)) + ' 个订单补充地址快照';

PRINT '数据初始化完成';
