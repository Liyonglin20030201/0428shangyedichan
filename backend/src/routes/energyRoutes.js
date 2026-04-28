const express = require('express');
const router = express.Router();
const energyController = require('../controllers/energyController');
const { authenticateToken, requireProperty } = require('../middleware/auth');

router.use(authenticateToken);

// ==================== 表具管理 ====================

// 获取表具列表
router.get('/meters', energyController.getEnergyMeters);

// 创建表具（物业运营）
router.post('/meters', requireProperty, energyController.createEnergyMeter);

// ==================== 抄表管理 ====================

// 获取抄表记录列表
router.get('/readings', energyController.getEnergyReadings);

// 创建抄表记录（物业运营）
router.post('/readings', requireProperty, energyController.createEnergyReading);

// ==================== 能耗告警 ====================

// 获取能耗告警列表
router.get('/alerts', energyController.getEnergyAlerts);

// 从告警创建排查工单（物业运营）
router.post('/alerts/:alertId/create-work-order', requireProperty, energyController.createWorkOrderFromAlert);

// ==================== 费率管理 ====================

// 获取费率列表
router.get('/rates', energyController.getEnergyRates);

// 创建费率（物业运营）
router.post('/rates', requireProperty, energyController.createEnergyRate);

// ==================== 统计分析 ====================

// 获取能耗统计
router.get('/stats', energyController.getEnergyStats);

module.exports = router;
