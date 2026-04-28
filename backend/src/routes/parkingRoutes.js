const express = require('express');
const router = express.Router();
const parkingController = require('../controllers/parkingController');
const { authenticateToken, requireProperty } = require('../middleware/auth');

router.use(authenticateToken);

// ==================== 车位管理 ====================

// 获取车位列表
router.get('/spaces', parkingController.getParkingSpaces);

// 获取车位统计
router.get('/stats', parkingController.getParkingStats);

// 获取车位详情
router.get('/spaces/:id', parkingController.getParkingSpaceById);

// 创建车位（物业运营）
router.post('/spaces', requireProperty, parkingController.createParkingSpace);

// 更新车位（物业运营）
router.put('/spaces/:id', requireProperty, parkingController.updateParkingSpace);

// 删除车位（物业运营）
router.delete('/spaces/:id', requireProperty, parkingController.deleteParkingSpace);

// ==================== 月租绑定管理 ====================

// 获取月租绑定列表
router.get('/leases', parkingController.getParkingLeases);

// 创建月租绑定（物业运营）
router.post('/leases', requireProperty, parkingController.createParkingLease);

// 解约月租绑定（物业运营）
router.post('/leases/:id/terminate', requireProperty, parkingController.terminateParkingLease);

// ==================== 临时停车管理 ====================

// 获取临停记录列表
router.get('/temp-records', parkingController.getTempRecords);

// 入场登记（物业运营）
router.post('/temp-records', requireProperty, parkingController.createTempEntry);

// 出场处理（物业运营）
router.post('/temp-records/:id/exit', requireProperty, parkingController.processTempExit);

// 确认缴费（物业运营）
router.post('/temp-records/:id/pay', requireProperty, parkingController.confirmTempPayment);

module.exports = router;
