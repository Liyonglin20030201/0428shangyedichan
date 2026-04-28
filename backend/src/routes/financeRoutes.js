const express = require('express');
const router = express.Router();
const financeController = require('../controllers/financeController');
const { authenticateToken, requireFinance } = require('../middleware/auth');

// 所有财务管理路由都需要认证
router.use(authenticateToken);

// ==================== 收款管理 ====================

// 获取收款记录列表
router.get('/payments', financeController.getPayments);

// 获取收款详情
router.get('/payments/:id', financeController.getPaymentById);

// 新增收款（财务）
router.post('/payments', requireFinance, financeController.createPayment);

// 撤销收款（财务）
router.post('/payments/:id/cancel', requireFinance, financeController.cancelPayment);

// ==================== 发票管理 ====================

// 获取发票列表
router.get('/invoices', financeController.getInvoices);

// 开具发票（财务）
router.post('/invoices', requireFinance, financeController.createInvoice);

// 作废发票（财务）
router.post('/invoices/:id/void', requireFinance, financeController.voidInvoice);

// ==================== 财务报表 ====================

// 获取财务统计数据
router.get('/stats', financeController.getFinanceStats);

module.exports = router;
