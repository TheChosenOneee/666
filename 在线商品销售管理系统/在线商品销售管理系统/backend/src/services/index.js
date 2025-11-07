import db from '../models/database';

class SportsGoodsService {
    async getOrders() {
        const query = 'SELECT * FROM 订单';
        const result = await db.query(query);
        return result;
    }

    async getOrderDetails(orderId) {
        const query = 'SELECT * FROM 订单明细 WHERE 订单编号 = ?';
        const result = await db.query(query, [orderId]);
        return result;
    }

    async getCustomers() {
        const query = 'SELECT * FROM 客户';
        const result = await db.query(query);
        return result;
    }

    async getProducts() {
        const query = 'SELECT * FROM 商品';
        const result = await db.query(query);
        return result;
    }

    async createOrder(orderData) {
        const query = 'INSERT INTO 订单 (客户编号, 订单日期, 总金额) VALUES (?, ?, ?)';
        const result = await db.query(query, [orderData.客户编号, orderData.订单日期, orderData.总金额]);
        return result.insertId;
    }

    async createOrderDetail(orderDetailData) {
        const query = 'INSERT INTO 订单明细 (订单编号, 商品编号, 数量, 单价) VALUES (?, ?, ?, ?)';
        const result = await db.query(query, [orderDetailData.订单编号, orderDetailData.商品编号, orderDetailData.数量, orderDetailData.单价]);
        return result.insertId;
    }

    async logInventoryChange(inventoryLogData) {
        const query = 'INSERT INTO 库存日志 (商品编号, 变动数量, 变动类型, 变动日期) VALUES (?, ?, ?, ?)';
        const result = await db.query(query, [inventoryLogData.商品编号, inventoryLogData.变动数量, inventoryLogData.变动类型, inventoryLogData.变动日期]);
        return result.insertId;
    }

    async createCustomer(customerData) {
        const query = 'INSERT INTO 客户 (客户名称, 联系方式, 地址) VALUES (?, ?, ?)'
        const result = await db.query(query, [customerData.name, customerData.contact, customerData.address])
        return result.insertId
    }

    async getOrderById(orderId) {
        const query = 'SELECT * FROM 订单 WHERE 订单编号 = ?';
        const result = await db.query(query, [orderId]);
        return result[0];
    }
}

export default new SportsGoodsService();