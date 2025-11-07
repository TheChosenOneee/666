-- 创建商品评价表
-- 需求: 9.1, 9.2, 9.3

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

-- 创建索引以提高查询性能
CREATE INDEX idx_review_product ON ProductReview(商品ID);
CREATE INDEX idx_review_customer ON ProductReview(客户ID);
CREATE INDEX idx_review_order ON ProductReview(订单ID);

PRINT '商品评价表创建成功';
