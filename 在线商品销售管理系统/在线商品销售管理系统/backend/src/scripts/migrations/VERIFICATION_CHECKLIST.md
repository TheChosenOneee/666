# 数据库迁移验证清单

## 执行前检查

- [ ] 已备份数据库
- [ ] 数据库连接配置正确（config/database.js）
- [ ] 数据库用户有足够权限（CREATE TABLE, ALTER TABLE, CREATE VIEW）
- [ ] Node.js环境已安装
- [ ] 已安装项目依赖（npm install）

## 执行迁移

### 方式一：使用Node.js脚本（推荐）

```bash
cd backend
node src/scripts/runMigrations.js
```

### 方式二：使用SSMS

1. 打开SQL Server Management Studio
2. 连接到数据库
3. 打开 `run_all_migrations.sql`
4. 执行脚本

## 执行后验证

### 1. 验证表是否创建

```sql
-- 应该返回2行
SELECT TABLE_NAME 
FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_NAME IN ('ShoppingCart', 'ProductReview');
```

预期结果：
- ShoppingCart
- ProductReview

### 2. 验证购物车表结构

```sql
SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'ShoppingCart'
ORDER BY ORDINAL_POSITION;
```

预期字段：
- 购物车ID (int, NO)
- 客户ID (int, NO)
- 商品ID (int, NO)
- 数量 (int, NO)
- 添加时间 (datetime, NO)
- 更新时间 (datetime, NO)

### 3. 验证商品评价表结构

```sql
SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'ProductReview'
ORDER BY ORDINAL_POSITION;
```

预期字段：
- 评价ID (int, NO)
- 商品ID (int, NO)
- 客户ID (int, NO)
- 订单ID (int, NO)
- 评分 (int, NO)
- 评价内容 (nvarchar, YES)
- 评价时间 (datetime, NO)

### 4. 验证订单表新增字段

```sql
SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'SalesOrder'
AND COLUMN_NAME IN ('订单金额', '收货人', '联系电话', '配送地址');
```

预期字段：
- 订单金额 (decimal, YES)
- 收货人 (nvarchar, YES)
- 联系电话 (nvarchar, YES)
- 配送地址 (nvarchar, YES)

### 5. 验证商品表新增字段

```sql
SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Product'
AND COLUMN_NAME IN ('库存预警阈值', '销量');
```

预期字段：
- 库存预警阈值 (int, NO, DEFAULT 10)
- 销量 (int, NO, DEFAULT 0)

### 6. 验证外键约束

```sql
-- 购物车表的外键
SELECT 
    fk.name AS 约束名称,
    OBJECT_NAME(fk.parent_object_id) AS 表名,
    COL_NAME(fc.parent_object_id, fc.parent_column_id) AS 列名,
    OBJECT_NAME(fk.referenced_object_id) AS 引用表,
    COL_NAME(fc.referenced_object_id, fc.referenced_column_id) AS 引用列
FROM sys.foreign_keys AS fk
INNER JOIN sys.foreign_key_columns AS fc 
    ON fk.object_id = fc.constraint_object_id
WHERE OBJECT_NAME(fk.parent_object_id) IN ('ShoppingCart', 'ProductReview');
```

预期约束：
- ShoppingCart → Customer (客户ID)
- ShoppingCart → Product (商品ID)
- ProductReview → Product (商品ID)
- ProductReview → Customer (客户ID)
- ProductReview → SalesOrder (订单ID)

### 7. 验证唯一约束

```sql
SELECT 
    tc.CONSTRAINT_NAME,
    tc.TABLE_NAME,
    kcu.COLUMN_NAME
FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu 
    ON tc.CONSTRAINT_NAME = kcu.CONSTRAINT_NAME
WHERE tc.CONSTRAINT_TYPE = 'UNIQUE'
AND tc.TABLE_NAME IN ('ShoppingCart', 'ProductReview');
```

预期约束：
- ShoppingCart: UQ_Cart_Customer_Product (客户ID, 商品ID)
- ProductReview: UQ_Review_Order_Product (订单ID, 商品ID)

### 8. 验证检查约束

```sql
SELECT 
    cc.name AS 约束名称,
    OBJECT_NAME(cc.parent_object_id) AS 表名,
    cc.definition AS 约束定义
FROM sys.check_constraints cc
WHERE OBJECT_NAME(cc.parent_object_id) IN ('ShoppingCart', 'ProductReview');
```

预期约束：
- ShoppingCart: CK_Cart_Quantity (数量 > 0)
- ProductReview: CK_Review_Rating (评分 BETWEEN 1 AND 5)

### 9. 验证索引

```sql
SELECT 
    i.name AS 索引名称,
    OBJECT_NAME(i.object_id) AS 表名,
    COL_NAME(ic.object_id, ic.column_id) AS 列名,
    i.type_desc AS 索引类型
FROM sys.indexes i
INNER JOIN sys.index_columns ic 
    ON i.object_id = ic.object_id AND i.index_id = ic.index_id
WHERE OBJECT_NAME(i.object_id) IN ('ShoppingCart', 'ProductReview')
AND i.is_primary_key = 0
ORDER BY OBJECT_NAME(i.object_id), i.name;
```

预期索引：
- ShoppingCart: idx_cart_customer
- ShoppingCart: idx_cart_product
- ProductReview: idx_review_product
- ProductReview: idx_review_customer
- ProductReview: idx_review_order

### 10. 验证视图

```sql
-- 验证视图是否存在
SELECT TABLE_NAME 
FROM INFORMATION_SCHEMA.VIEWS 
WHERE TABLE_NAME = 'vw_ProductWithReviewStats';

-- 测试视图查询
SELECT TOP 5 * FROM vw_ProductWithReviewStats;
```

预期结果：
- 视图存在
- 查询返回商品数据，包含平均评分和评价数量字段

### 11. 验证数据初始化

```sql
-- 验证商品的库存预警阈值和销量
SELECT 
    COUNT(*) AS 商品总数,
    COUNT(库存预警阈值) AS 有预警阈值的商品数,
    COUNT(销量) AS 有销量的商品数
FROM Product;

-- 验证订单的地址快照
SELECT 
    COUNT(*) AS 订单总数,
    COUNT(收货人) AS 有收货人的订单数,
    COUNT(联系电话) AS 有联系电话的订单数
FROM SalesOrder;
```

预期结果：
- 所有商品都有库存预警阈值和销量
- 所有订单都有收货人和联系电话

## 功能测试

### 测试购物车表

```sql
-- 插入测试数据
INSERT INTO ShoppingCart (客户ID, 商品ID, 数量)
VALUES (1, 1, 2);

-- 查询测试
SELECT * FROM ShoppingCart WHERE 客户ID = 1;

-- 清理测试数据
DELETE FROM ShoppingCart WHERE 客户ID = 1 AND 商品ID = 1;
```

### 测试商品评价表

```sql
-- 插入测试数据（需要有效的订单ID）
-- INSERT INTO ProductReview (商品ID, 客户ID, 订单ID, 评分, 评价内容)
-- VALUES (1, 1, 1, 5, '测试评价');

-- 查询测试
-- SELECT * FROM ProductReview WHERE 商品ID = 1;

-- 清理测试数据
-- DELETE FROM ProductReview WHERE 评价内容 = '测试评价';
```

### 测试视图

```sql
-- 查询有评价的商品
SELECT * FROM vw_ProductWithReviewStats 
WHERE 评价数量 > 0;

-- 查询没有评价的商品
SELECT * FROM vw_ProductWithReviewStats 
WHERE 评价数量 = 0;
```

## 问题排查

### 如果表已存在

迁移脚本是幂等的，可以安全地重复执行。如果表已存在，脚本会跳过创建步骤。

### 如果外键约束失败

检查引用的表（Customer, Product, SalesOrder）是否存在，以及是否有数据。

### 如果视图创建失败

检查ProductReview表是否已创建，以及Product表是否有新增的字段。

### 如果数据初始化失败

检查Product和SalesOrder表是否有数据，以及Customer表是否存在。

## 完成标记

- [ ] 所有表创建成功
- [ ] 所有字段添加成功
- [ ] 所有约束创建成功
- [ ] 所有索引创建成功
- [ ] 视图创建成功
- [ ] 数据初始化成功
- [ ] 功能测试通过

## 下一步

迁移验证通过后，可以继续：

1. 创建Sequelize模型（ShoppingCart, ProductReview）
2. 更新现有模型（Product, SalesOrder）
3. 实现购物车API
4. 实现商品评价API
