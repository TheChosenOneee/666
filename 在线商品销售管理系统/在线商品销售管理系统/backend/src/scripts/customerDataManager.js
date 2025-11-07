/**
 * 客户数据管理命令行工具
 * 用法示例：
 * node customerDataManager.js delete-all               // 删除所有客户数据
 * node customerDataManager.js delete-by-id 1           // 删除ID为1的客户
 * node customerDataManager.js delete-by-level 普通      // 删除所有普通会员
 * node customerDataManager.js count                    // 统计客户数量
 * node customerDataManager.js list                     // 列出所有客户
 */
const { deleteAllCustomers, deleteCustomersByCondition, deleteCustomerById } = require('./deleteCustomers');
const Customer = require('../models/Customer');
const sequelize = require('../config/database');

// 统计客户数量
async function countCustomers() {
  try {
    const count = await Customer.count();
    console.log(`数据库中共有 ${count} 条客户记录`);
    return count;
  } catch (error) {
    console.error('统计客户数量失败：', error);
    throw error;
  }
}

// 列出所有客户
async function listAllCustomers() {
  try {
    const customers = await Customer.findAll({
      order: [['客户ID', 'ASC']]
    });
    
    console.log('所有客户数据：');
    console.log('------------------------------------------------------');
    console.log('ID\t姓名\t\t电话\t\t会员等级');
    console.log('------------------------------------------------------');
    
    customers.forEach(customer => {
      console.log(`${customer.客户ID}\t${customer.姓名}\t\t${customer.联系电话 || '无'}\t\t${customer.会员等级}`);
    });
    
    console.log('------------------------------------------------------');
    console.log(`共 ${customers.length} 条记录`);
    
    return customers;
  } catch (error) {
    console.error('获取客户列表失败：', error);
    throw error;
  }
}

// 主函数
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];
  
  try {
    switch (command) {
      case 'delete-all':
        // 删除所有客户数据
        console.log('警告：即将删除所有客户数据，此操作不可恢复！');
        console.log('5秒后开始执行，按Ctrl+C取消...');
        await new Promise(resolve => setTimeout(resolve, 5000));
        await deleteAllCustomers();
        break;
        
      case 'delete-by-id':
        // 删除指定ID的客户
        const customerId = parseInt(args[1]);
        if (isNaN(customerId)) {
          console.error('错误：客户ID必须是一个数字');
          process.exit(1);
        }
        await deleteCustomerById(customerId);
        break;
        
      case 'delete-by-level':
        // 删除指定会员等级的客户
        const memberLevel = args[1];
        if (!memberLevel) {
          console.error('错误：必须指定会员等级');
          process.exit(1);
        }
        await deleteCustomersByCondition({ 会员等级: memberLevel });
        break;
        
      case 'count':
        // 统计客户数量
        await countCustomers();
        break;
        
      case 'list':
        // 列出所有客户
        await listAllCustomers();
        break;
        
      default:
        console.log(`
客户数据管理工具

用法:
  node customerDataManager.js [命令] [参数]

命令:
  delete-all               删除所有客户数据（谨慎使用）
  delete-by-id <ID>        删除指定ID的客户
  delete-by-level <等级>    删除指定会员等级的客户
  count                    统计客户总数
  list                     列出所有客户

示例:
  node customerDataManager.js delete-by-id 1        # 删除ID为1的客户
  node customerDataManager.js delete-by-level 普通   # 删除所有普通会员
        `);
        break;
    }
  } catch (error) {
    console.error('执行操作失败：', error);
    process.exit(1);
  } finally {
    // 关闭数据库连接
    await sequelize.close();
  }
}

// 执行主函数
main().then(() => {
  console.log('操作完成');
  process.exit(0);
}).catch(error => {
  console.error('操作失败：', error);
  process.exit(1);
}); 