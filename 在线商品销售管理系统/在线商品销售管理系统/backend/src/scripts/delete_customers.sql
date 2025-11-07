-- 警告：以下SQL语句将会删除客户表中的数据，请谨慎使用
-- 执行前请确保已备份数据库

-- 方法1：删除所有客户数据（保留表结构）
DELETE FROM Customer;
-- 重置自增ID（SQL Server）
DBCC CHECKIDENT ('Customer', RESEED, 0);

-- 方法2：按条件删除 - 删除特定会员等级的客户
-- DELETE FROM Customer WHERE 会员等级 = '普通';

-- 方法3：删除指定ID的客户
-- DELETE FROM Customer WHERE 客户ID = 1;

-- 方法4：删除多个ID的客户
-- DELETE FROM Customer WHERE 客户ID IN (1, 2, 3);

-- 方法5：删除特定日期后创建的客户（如果有创建日期字段）
-- DELETE FROM Customer WHERE 创建日期 > '2023-01-01';

-- 方法6：截断表（完全清空并重置）- 更快但不能有WHERE条件
-- TRUNCATE TABLE Customer;

-- 查询删除后的客户数量
SELECT COUNT(*) AS 剩余客户数量 FROM Customer;

-- 列出剩余客户
SELECT 客户ID, 姓名, 联系电话, 电子邮箱, 地址, 会员等级 FROM Customer; 