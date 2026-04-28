const express = require('express');
const router = express.Router();
const workOrderController = require('../controllers/workOrderController');
const { authenticateToken, requireProperty } = require('../middleware/auth');

// 所有工单管理路由都需要认证
router.use(authenticateToken);

// 获取工单列表
router.get('/', workOrderController.getWorkOrders);

// 获取工单统计
router.get('/stats', workOrderController.getWorkOrderStats);

// 获取工单详情
router.get('/:id', workOrderController.getWorkOrderById);

// 创建工单
router.post('/', workOrderController.createWorkOrder);

// 更新工单
router.put('/:id', workOrderController.updateWorkOrder);

// 派单（物业运营）
router.post('/:id/assign', requireProperty, workOrderController.assignWorkOrder);

// 开始处理工单
router.post('/:id/start', workOrderController.startWorkOrder);

// 完成工单
router.post('/:id/complete', workOrderController.completeWorkOrder);

// 取消工单
router.post('/:id/cancel', workOrderController.cancelWorkOrder);

module.exports = router;
