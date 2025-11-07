-- 修改商品表结构
-- 需求: 10.1, 10.3, 11.3

-- 添加库存预警阈值字段（默认10）
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Product') AND name = '库存预警阈值')
BEGIN
    ALTER TABLE Product ADD 库存预警阈值 INT NOT NULL DEFAULT 10;
    PRINT '库存预警阈值字段添加成功';
END
ELSE
BEGIN
    PRINT '库存预警阈值字段已存在';
END

-- 添加销量字段（默认0）
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Product') AND name = '销量')
BEGIN
    ALTER TABLE Product ADD 销量 INT NOT NULL DEFAULT 0;
    PRINT '销量字段添加成功';
END
ELSE
BEGIN
    PRINT '销量字段已存在';
END

PRINT '商品表结构修改完成';
