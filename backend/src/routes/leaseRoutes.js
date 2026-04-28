const express = require('express');
const router = express.Router();
const leaseController = require('../controllers/leaseController');
const { authenticateToken, requireProperty } = require('../middleware/auth');

// 所有租赁管理路由都需要认证
router.use(authenticateToken);

// ==================== 租户管理 ====================

// 获取租户列表
router.get('/tenants', leaseController.getTenants);

// 获取所有租户（下拉框）
router.get('/tenants/all', leaseController.getAllTenants);

// 获取租户详情
router.get('/tenants/:id', leaseController.getTenantById);

// 创建租户（物业运营）
router.post('/tenants', requireProperty, leaseController.createTenant);

// 更新租户（物业运营）
router.put('/tenants/:id', requireProperty, leaseController.updateTenant);

// 删除租户（物业运营）
router.delete('/tenants/:id', requireProperty, leaseController.deleteTenant);

// ==================== 合同管理 ====================

// 获取合同列表
router.get('/contracts', leaseController.getContracts);

// 获取合同详情
router.get('/contracts/:id', leaseController.getContractById);

// 创建合同（物业运营）
router.post('/contracts', requireProperty, leaseController.createContract);

// 续约合同（物业运营）
router.post('/contracts/:id/renew', requireProperty, leaseController.renewContract);

// 解约合同（物业运营）
router.post('/contracts/:id/terminate', requireProperty, leaseController.terminateContract);

// ==================== 账单管理 ====================

// 获取账单列表
router.get('/bills', leaseController.getBills);

// 获取账单详情
router.get('/bills/:id', leaseController.getBillById);

// 创建账单（物业运营）
router.post('/bills', requireProperty, leaseController.createBill);

module.exports = router;
