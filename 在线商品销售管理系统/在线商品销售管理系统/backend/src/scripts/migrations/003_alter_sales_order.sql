-- 修改订单表结构
-- 需求: 4.1, 4.6, 6.3

-- 添加订单金额字段（用于存储订单总金额，提高查询性能）
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('SalesOrder') AND name = '订单金额')
BEGIN
    ALTER TABLE SalesOrder ADD 订单金额 DECIMAL(10,2);
    PRINT '订单金额字段添加成功';
END
ELSE
BEGIN
    PRINT '订单金额字段已存在';
END

-- 添加收货人字段（地址快照，保存订单创建时的收货信息）
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('SalesOrder') AND name = '收货人')
BEGIN
    ALTER TABLE SalesOrder ADD 收货人 NVARCHAR(50);
    PRINT '收货人字段添加成功';
END
ELSE
BEGIN
    PRINT '收货人字段已存在';
END

-- 添加联系电话字段（地址快照，保存订单创建时的收货信息）
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('SalesOrder') AND name = '联系电话')
BEGIN
    ALTER TABLE SalesOrder ADD 联系电话 NVARCHAR(20);
    PRINT '联系电话字段添加成功';
END
ELSE
BEGIN
    PRINT '联系电话字段已存在';
END

-- 验证配送地址字段是否存在
IF EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('SalesOrder') AND name = '配送地址')
BEGIN
    PRINT '配送地址字段已存在，验证通过';
END
ELSE
BEGIN
    PRINT '警告：配送地址字段不存在';
END

PRINT '订单表结构修改完成';
