const express = require('express');
const router = express.Router();
const announcementController = require('../controllers/announcementController');
const { authenticateToken, requireProperty, requireAdmin } = require('../middleware/auth');

router.use(authenticateToken);

// ==================== 公告管理 ====================

// 获取公告列表
router.get('/announcements', announcementController.getAnnouncements);

// 获取公告详情
router.get('/announcements/:id', announcementController.getAnnouncementById);

// 创建公告（管理员或物业运营）
router.post('/announcements', requireProperty, announcementController.createAnnouncement);

// ==================== 消息管理 ====================

// 获取消息列表
router.get('/messages', announcementController.getMessages);

// 标记消息已读
router.post('/messages/:id/read', announcementController.markMessageRead);

// ==================== 反馈管理 ====================

// 获取反馈列表
router.get('/feedbacks', announcementController.getFeedbacks);

// 创建反馈（租户或物业都可）
router.post('/feedbacks', announcementController.createFeedback);

// 派单反馈（物业运营）
router.post('/feedbacks/:id/assign', requireProperty, announcementController.assignFeedback);

// 回复反馈（物业运营）
router.post('/feedbacks/:id/reply', requireProperty, announcementController.replyFeedback);

// ==================== 催缴通知 ====================

// 创建欠款催缴通知（财务或物业运营）
router.post('/arrears-notification', requireProperty, announcementController.createArrearsNotification);

// ==================== 通知记录 ====================

// 获取通知列表
router.get('/notifications', announcementController.getNotifications);

// ==================== 统计 ====================

// 获取消息统计
router.get('/stats', announcementController.getMessageStats);

module.exports = router;
