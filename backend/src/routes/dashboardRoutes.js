const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticateToken } = require('../middleware/auth');

// 所有仪表盘路由都需要认证
router.use(authenticateToken);

// 获取仪表盘统计数据
router.get('/stats', dashboardController.getDashboardStats);

// 获取租金收入趋势
router.get('/rent-trend', dashboardController.getRentTrend);

// 获取楼盘出租情况
router.get('/building-occupancy', dashboardController.getBuildingOccupancy);

// 获取单元状态分布
router.get('/unit-status', dashboardController.getUnitStatusDistribution);

// 获取最近活动
router.get('/recent-activities', dashboardController.getRecentActivities);

// 获取到期提醒
router.get('/expiry-alerts', dashboardController.getExpiryAlerts);

module.exports = router;
