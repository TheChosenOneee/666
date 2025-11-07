/**
 * 删除客户表数据的脚本
 * 可以删除所有数据或按条件删除
 */
const sequelize = require('../config/database');
const Customer = require('../models/Customer');

/**
 * 删除所有客户数据
 * 谨慎使用，此操作不可恢复
 */
async function deleteAllCustomers() {
  try {
    // 开始事务
    const transaction = await sequelize.transaction();
    
    try {
      // 删除所有客户数据
      const deletedCount = await Customer.destroy({
        where: {},
        truncate: false, // 不使用TRUNCATE，使用DELETE FROM以便记录操作日志
        transaction
      });
      
      // 提交事务
      await transaction.commit();
      
      console.log(`成功删除所有客户数据，共删除 ${deletedCount} 条记录`);
      return deletedCount;
    } catch (error) {
      // 发生错误时回滚事务
      await transaction.rollback();
      console.error('删除客户数据失败：', error);
      throw error;
    }
  } catch (error) {
    console.error('执行删除操作失败：', error);
    throw error;
  }
}

/**
 * 按条件删除客户数据
 * @param {Object} conditions - 删除条件，例如 { 会员等级: '普通' }
 */
async function deleteCustomersByCondition(conditions) {
  if (!conditions || Object.keys(conditions).length === 0) {
    throw new Error('删除条件不能为空');
  }
  
  try {
    // 开始事务
    const transaction = await sequelize.transaction();
    
    try {
      // 按条件删除客户数据
      const deletedCount = await Customer.destroy({
        where: conditions,
        transaction
      });
      
      // 提交事务
      await transaction.commit();
      
      console.log(`成功按条件删除客户数据，共删除 ${deletedCount} 条记录`);
      return deletedCount;
    } catch (error) {
      // 发生错误时回滚事务
      await transaction.rollback();
      console.error('按条件删除客户数据失败：', error);
      throw error;
    }
  } catch (error) {
    console.error('执行删除操作失败：', error);
    throw error;
  }
}

/**
 * 删除指定ID的客户
 * @param {number} customerId - 要删除的客户ID
 */
async function deleteCustomerById(customerId) {
  if (!customerId) {
    throw new Error('客户ID不能为空');
  }
  
  try {
    // 开始事务
    const transaction = await sequelize.transaction();
    
    try {
      // 删除指定ID的客户
      const deletedCount = await Customer.destroy({
        where: { 客户ID: customerId },
        transaction
      });
      
      // 提交事务
      await transaction.commit();
      
      if (deletedCount === 0) {
        console.log(`客户ID ${customerId} 不存在，没有记录被删除`);
      } else {
        console.log(`成功删除客户ID为 ${customerId} 的记录`);
      }
      
      return deletedCount;
    } catch (error) {
      // 发生错误时回滚事务
      await transaction.rollback();
      console.error(`删除客户ID ${customerId} 失败：`, error);
      throw error;
    }
  } catch (error) {
    console.error('执行删除操作失败：', error);
    throw error;
  }
}

// 示例使用方法
async function runExample() {
  try {
    // 示例1：删除指定ID的客户
    // const deletedCount1 = await deleteCustomerById(1);
    // console.log(`示例1结果: ${deletedCount1}`);
    
    // 示例2：按条件删除客户 - 删除所有普通会员
    // const deletedCount2 = await deleteCustomersByCondition({ 会员等级: '普通' });
    // console.log(`示例2结果: ${deletedCount2}`);
    
    // 示例3：删除所有客户（谨慎使用）
    // const deletedCount3 = await deleteAllCustomers();
    // console.log(`示例3结果: ${deletedCount3}`);
    
    console.log('请取消注释要运行的示例代码');
  } catch (error) {
    console.error('运行示例时出错：', error);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 如果直接运行此脚本，则执行示例
if (require.main === module) {
  runExample().then(() => {
    console.log('脚本执行完成');
    process.exit(0);
  }).catch((error) => {
    console.error('脚本执行失败：', error);
    process.exit(1);
  });
}

// 导出函数以便在其他地方使用
module.exports = {
  deleteAllCustomers,
  deleteCustomersByCondition,
  deleteCustomerById
}; 