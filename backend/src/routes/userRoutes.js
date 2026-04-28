const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// 所有用户路由都需要认证
router.use(authenticateToken);

// 获取用户列表（管理员）
router.get('/', requireAdmin, userController.getUsers);

// 获取用户详情（管理员）
router.get('/:id', requireAdmin, userController.getUserById);

// 创建用户（管理员）
router.post('/', requireAdmin, userController.createUser);

// 更新用户（管理员）
router.put('/:id', requireAdmin, userController.updateUser);

// 删除用户（管理员）
router.delete('/:id', requireAdmin, userController.deleteUser);

// 重置密码（管理员）
router.post('/:id/reset-password', requireAdmin, userController.resetPassword);

module.exports = router;
