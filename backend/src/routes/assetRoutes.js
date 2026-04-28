const express = require('express');
const router = express.Router();
const assetController = require('../controllers/assetController');
const { authenticateToken, requireProperty } = require('../middleware/auth');

// 所有资产管理路由都需要认证
router.use(authenticateToken);

// ==================== 楼盘管理 ====================

// 获取楼盘列表
router.get('/buildings', assetController.getBuildings);

// 获取所有楼盘（下拉框）
router.get('/buildings/all', assetController.getAllBuildings);

// 获取楼盘详情
router.get('/buildings/:id', assetController.getBuildingById);

// 创建楼盘（物业运营）
router.post('/buildings', requireProperty, assetController.createBuilding);

// 更新楼盘（物业运营）
router.put('/buildings/:id', requireProperty, assetController.updateBuilding);

// 删除楼盘（物业运营）
router.delete('/buildings/:id', requireProperty, assetController.deleteBuilding);

// ==================== 楼层管理 ====================

// 获取楼层列表
router.get('/floors', assetController.getFloors);

// 根据楼盘获取楼层（下拉框）
router.get('/buildings/:buildingId/floors', assetController.getFloorsByBuilding);

// 创建楼层（物业运营）
router.post('/floors', requireProperty, assetController.createFloor);

// 更新楼层（物业运营）
router.put('/floors/:id', requireProperty, assetController.updateFloor);

// 删除楼层（物业运营）
router.delete('/floors/:id', requireProperty, assetController.deleteFloor);

// ==================== 单元管理 ====================

// 获取单元列表
router.get('/units', assetController.getUnits);

// 获取单元详情
router.get('/units/:id', assetController.getUnitById);

// 创建单元（物业运营）
router.post('/units', requireProperty, assetController.createUnit);

// 更新单元（物业运营）
router.put('/units/:id', requireProperty, assetController.updateUnit);

// 删除单元（物业运营）
router.delete('/units/:id', requireProperty, assetController.deleteUnit);

module.exports = router;
