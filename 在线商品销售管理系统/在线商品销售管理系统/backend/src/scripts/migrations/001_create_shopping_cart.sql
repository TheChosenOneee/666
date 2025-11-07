-- 创建购物车表
-- 需求: 2.1, 2.2, 3.1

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

-- 创建索引以提高查询性能
CREATE INDEX idx_cart_customer ON ShoppingCart(客户ID);
CREATE INDEX idx_cart_product ON ShoppingCart(商品ID);

PRINT '购物车表创建成功';
