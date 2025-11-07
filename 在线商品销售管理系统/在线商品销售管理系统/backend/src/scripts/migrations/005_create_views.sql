-- 创建数据库视图
-- 需求: 9.3

-- 删除视图（如果已存在）
IF OBJECT_ID('vw_ProductWithReviewStats', 'V') IS NOT NULL
BEGIN
    DROP VIEW vw_ProductWithReviewStats;
    PRINT '已删除旧的商品评分统计视图';
END

-- 创建商品评分统计视图
GO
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
    p.销量;
GO

PRINT '商品评分统计视图创建成功';
