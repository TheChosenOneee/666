# 数据库迁移脚本

本目录包含购物车和系统增强功能的数据库迁移脚本。

## 迁移文件列表

1. **001_create_shopping_cart.sql** - 创建购物车表
   - 创建ShoppingCart表
   - 添加外键约束和唯一约束
   - 创建索引

2. **002_create_product_review.sql** - 创建商品评价表
   - 创建ProductReview表
   - 添加外键约束和唯一约束
   - 创建索引

3. **003_alter_sales_order.sql** - 修改订单表结构
   - 添加订单金额字段
   - 添加收货人和联系电话字段（地址快照）
   - 验证配送地址字段

4. **004_alter_product.sql** - 修改商品表结构
   - 添加库存预警阈值字段
   - 添加销量字段

5. **005_create_views.sql** - 创建数据库视图
   - 创建商品评分统计视图（vw_ProductWithReviewStats）

6. **006_data_initialization.sql** - 数据初始化
   - 为现有商品设置默认库存预警阈值
   - 为现有商品初始化销量
   - 为现有订单补充地址快照

## 执行方式

### 方式一：使用Node.js脚本（推荐）

在backend目录下运行：

```bash
node src/scripts/runMigrations.js
```

此脚本会：
- 自动连接数据库
- 按顺序执行所有迁移文件
- 显示执行结果
- 处理错误

### 方式二：使用SQL Server Management Studio

1. 打开SQL Server Management Studio
2. 连接到数据库
3. 打开 `run_all_migrations.sql` 文件
4. 执行脚本

### 方式三：单独执行迁移文件

如果需要单独执行某个迁移，可以：

1. 在SSMS中打开对应的SQL文件
2. 确保已连接到正确的数据库（SportingGoodsDB）
3. 执行脚本

## 注意事项

1. **幂等性**：所有迁移脚本都是幂等的，可以安全地重复执行
2. **顺序**：迁移必须按照编号顺序执行
3. **备份**：执行迁移前建议备份数据库
4. **权限**：确保数据库用户有足够的权限创建表、修改表结构和创建视图

## 回滚

如果需要回滚迁移，可以手动执行以下操作：

```sql
-- 删除新创建的表
DROP TABLE IF EXISTS ProductReview;
DROP TABLE IF EXISTS ShoppingCart;

-- 删除视图
DROP VIEW IF EXISTS vw_ProductWithReviewStats;

-- 删除新增的字段
ALTER TABLE SalesOrder DROP COLUMN IF EXISTS 订单金额;
ALTER TABLE SalesOrder DROP COLUMN IF EXISTS 收货人;
ALTER TABLE SalesOrder DROP COLUMN IF EXISTS 联系电话;
ALTER TABLE Product DROP COLUMN IF EXISTS 库存预警阈值;
ALTER TABLE Product DROP COLUMN IF EXISTS 销量;
```

## 验证

执行迁移后，可以运行以下查询验证：

```sql
-- 验证表是否创建
SELECT * FROM INFORMATION_SCHEMA.TABLES 
WHERE TABLE_NAME IN ('ShoppingCart', 'ProductReview');

-- 验证字段是否添加
SELECT COLUMN_NAME, DATA_TYPE 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'SalesOrder' 
AND COLUMN_NAME IN ('订单金额', '收货人', '联系电话');

SELECT COLUMN_NAME, DATA_TYPE 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Product' 
AND COLUMN_NAME IN ('库存预警阈值', '销量');

-- 验证视图是否创建
SELECT * FROM INFORMATION_SCHEMA.VIEWS 
WHERE TABLE_NAME = 'vw_ProductWithReviewStats';
```

## 相关需求

- 需求 1.1, 2.1, 3.1, 4.1, 5.1, 9.1 - 数据库架构更新
- 需求 2.1, 2.2, 3.1 - 购物车功能
- 需求 9.1, 9.2, 9.3 - 商品评价功能
- 需求 4.1, 4.6, 6.3 - 订单管理增强
- 需求 10.1, 10.3, 11.3 - 库存预警和统计
