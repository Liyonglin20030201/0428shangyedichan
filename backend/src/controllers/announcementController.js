const { Announcement, Message, Feedback, Notification, Tenant, User, WorkOrder, Bill, LeaseContract, Sequelize } = require('../models');
const { Op } = require('sequelize');
const dayjs = require('dayjs');

const generateAnnouncementNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  const count = await Announcement.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(year, date.getMonth(), 1), new Date(year, date.getMonth() + 1, 0)]
      }
    }
  });
  
  return `GG${year}${month}${String(count + 1).padStart(6, '0')}`;
};

const generateMessageNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  const count = await Message.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(year, date.getMonth(), 1), new Date(year, date.getMonth() + 1, 0)]
      }
    }
  });
  
  return `XX${year}${month}${String(count + 1).padStart(6, '0')}`;
};

const generateFeedbackNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  const count = await Feedback.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(year, date.getMonth(), 1), new Date(year, date.getMonth() + 1, 0)]
      }
    }
  });
  
  return `FK${year}${month}${String(count + 1).padStart(6, '0')}`;
};

const generateNotificationNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  const count = await Notification.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(date.getFullYear(), date.getMonth(), date.getDate()), new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)]
      }
    }
  });
  
  return `TZ${year}${month}${day}${String(count + 1).padStart(4, '0')}`;
};

const determineTargetUsers = async (targetType, targetIds) => {
  const targets = { users: [], tenants: [] };
  
  switch (targetType) {
    case 'all':
      targets.tenants = (await Tenant.findAll({ attributes: ['id'] })).map(t => t.id);
      targets.users = (await User.findAll({ attributes: ['id'] })).map(u => u.id);
      break;
      
    case 'tenant':
      if (targetIds && targetIds.length > 0) {
        targets.tenants = targetIds;
      }
      break;
      
    default:
      if (targetIds && targetIds.length > 0) {
        const { Unit } = require('../models');
        const units = await Unit.findAll({
          where: { id: targetIds },
          include: [{ model: LeaseContract, as: 'unitContracts', where: { status: 'active' }, required: false }]
        });
        
        const tenantIds = new Set();
        units.forEach(u => {
          u.unitContracts?.forEach(c => {
            if (c.tenantId) tenantIds.add(c.tenantId);
          });
        });
        targets.tenants = Array.from(tenantIds);
      }
  }
  
  return targets;
};

const getAnnouncements = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, announcementType, status, priority, isPopup, keyword } = req.query;
    
    const whereClause = {};
    
    if (announcementType) {
      whereClause.announcementType = announcementType;
    }
    
    if (status) {
      whereClause.status = status;
    }
    
    if (priority) {
      whereClause.priority = priority;
    }
    
    if (isPopup !== undefined) {
      whereClause.isPopup = isPopup === 'true';
    }
    
    if (keyword) {
      whereClause[Op.or] = [
        { title: { [Op.like]: `%${keyword}%` } },
        { summary: { [Op.like]: `%${keyword}%` } }
      ];
    }

    if (req.user?.role === 'tenant' && req.user?.tenantId) {
      whereClause[Op.and] = Sequelize.literal(`(
        targetType = 'all' OR
        (targetType = 'tenant' AND JSON_CONTAINS(targetIds, '${req.user.tenantId}'))
      )`);
    }

    const { count, rows } = await Announcement.findAndCountAll({
      where: whereClause,
      include: [
        { model: User, as: 'author', attributes: ['id', 'name', 'role'] }
      ],
      order: [['priority', 'DESC'], ['publishDate', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json({
      data: rows,
      total: count,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(count / parseInt(pageSize))
    });
  } catch (error) {
    console.error('获取公告列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getAnnouncementById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const announcement = await Announcement.findByPk(id, {
      include: [
        { model: User, as: 'author', attributes: ['id', 'name', 'role'] }
      ]
    });

    if (!announcement) {
      return res.status(404).json({ message: '公告不存在' });
    }

    await announcement.update({ viewCount: (announcement.viewCount || 0) + 1 });

    res.json(announcement);
  } catch (error) {
    console.error('获取公告详情错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const createAnnouncement = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { 
      title, content, summary, announcementType, priority,
      targetType, targetIds, publishDate, expireDate,
      isPopup, requireConfirmation, attachments, status, description
    } = req.body;

    if (!title || !content) {
      await transaction.rollback();
      return res.status(400).json({ message: '标题和内容不能为空' });
    }

    const announcementNo = await generateAnnouncementNo();

    const announcement = await Announcement.create({
      announcementNo,
      title,
      content,
      summary: summary || title.substring(0, 100),
      announcementType: announcementType || 'property',
      priority: priority || 'medium',
      targetType: targetType || 'all',
      targetIds: targetIds || [],
      publishDate: publishDate || new Date(),
      expireDate,
      isPopup: isPopup || false,
      requireConfirmation: requireConfirmation || false,
      confirmCount: 0,
      viewCount: 0,
      attachments,
      authorId: req.user?.id,
      status: status || 'published',
      description
    }, { transaction });

    if (status === 'published') {
      const targets = await determineTargetUsers(targetType, targetIds);
      
      for (const tenantId of targets.tenants) {
        const messageNo = await generateMessageNo();
        await Message.create({
          messageNo,
          messageType: 'announcement',
          senderType: 'system',
          receiverType: 'tenant',
          receiverId: tenantId,
          title: `新公告: ${title}`,
          content: summary || content.substring(0, 200),
          relatedType: 'announcement',
          relatedId: announcement.id,
          isRead: false,
          isPopup: isPopup,
          requireConfirmation: requireConfirmation,
          status: 'active'
        }, { transaction });
      }
    }

    await transaction.commit();

    const newAnnouncement = await Announcement.findByPk(announcement.id, {
      include: [{ model: User, as: 'author', attributes: ['id', 'name'] }]
    });

    res.status(201).json({ message: '公告创建成功', data: newAnnouncement });
  } catch (error) {
    await transaction.rollback();
    console.error('创建公告错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getMessages = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, messageType, isRead, receiverType, receiverId, keyword } = req.query;
    
    const whereClause = {};
    
    if (messageType) {
      whereClause.messageType = messageType;
    }
    
    if (isRead !== undefined) {
      whereClause.isRead = isRead === 'true';
    }
    
    if (receiverType) {
      whereClause.receiverType = receiverType;
    }
    
    if (receiverId) {
      whereClause.receiverId = receiverId;
    }
    
    if (keyword) {
      whereClause[Op.or] = [
        { title: { [Op.like]: `%${keyword}%` } },
        { content: { [Op.like]: `%${keyword}%` } }
      ];
    }

    if (req.user?.role === 'tenant' && req.user?.tenantId) {
      whereClause.receiverType = 'tenant';
      whereClause.receiverId = req.user.tenantId;
    }

    const { count, rows } = await Message.findAndCountAll({
      where: whereClause,
      include: [
        { model: User, as: 'sender', attributes: ['id', 'name'] },
        { model: User, as: 'receiverUser', attributes: ['id', 'name'] },
        { model: Tenant, as: 'receiverTenant', attributes: ['id', 'companyName'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json({
      data: rows,
      total: count,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(count / parseInt(pageSize))
    });
  } catch (error) {
    console.error('获取消息列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const markMessageRead = async (req, res) => {
  try {
    const { id } = req.params;
    const { confirm } = req.body;

    const message = await Message.findByPk(id);
    if (!message) {
      return res.status(404).json({ message: '消息不存在' });
    }

    const updateData = { isRead: true, readAt: new Date() };
    
    if (confirm && message.requireConfirmation) {
      updateData.isConfirmed = true;
      updateData.confirmedAt = new Date();
    }

    await message.update(updateData);

    res.json({ message: '消息已读' });
  } catch (error) {
    console.error('标记消息已读错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getFeedbacks = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, feedbackType, status, priority, tenantId, assigneeId, keyword } = req.query;
    
    const whereClause = {};
    
    if (feedbackType) {
      whereClause.feedbackType = feedbackType;
    }
    
    if (status) {
      whereClause.status = status;
    }
    
    if (priority) {
      whereClause.priority = priority;
    }
    
    if (tenantId) {
      whereClause.tenantId = tenantId;
    }
    
    if (assigneeId) {
      whereClause.assigneeId = assigneeId;
    }
    
    if (keyword) {
      whereClause[Op.or] = [
        { feedbackNo: { [Op.like]: `%${keyword}%` } },
        { title: { [Op.like]: `%${keyword}%` } },
        { content: { [Op.like]: `%${keyword}%` } }
      ];
    }

    if (req.user?.role === 'tenant' && req.user?.tenantId) {
      whereClause.tenantId = req.user.tenantId;
    }

    const { count, rows } = await Feedback.findAndCountAll({
      where: whereClause,
      include: [
        { model: Tenant, as: 'feedbackTenant', attributes: ['id', 'companyName', 'phone'] },
        { model: Unit, as: 'feedbackUnit' },
        { model: User, as: 'assignee', attributes: ['id', 'name', 'role'] },
        { model: WorkOrder, as: 'workOrder' }
      ],
      order: [['priority', 'DESC'], ['createdAt', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json({
      data: rows,
      total: count,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(count / parseInt(pageSize))
    });
  } catch (error) {
    console.error('获取反馈列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const createFeedback = async (req, res) => {
  try {
    const { 
      feedbackType, tenantId, unitId, contactPerson, contactPhone,
      title, content, attachments, priority
    } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: '标题和内容不能为空' });
    }

    const feedbackNo = await generateFeedbackNo();

    const feedback = await Feedback.create({
      feedbackNo,
      feedbackType: feedbackType || 'consult',
      tenantId,
      unitId,
      contactPerson,
      contactPhone,
      title,
      content,
      attachments,
      priority: priority || 'medium',
      status: 'pending'
    });

    const newFeedback = await Feedback.findByPk(feedback.id, {
      include: [
        { model: Tenant, as: 'feedbackTenant' },
        { model: Unit, as: 'feedbackUnit' }
      ]
    });

    res.status(201).json({ message: '反馈提交成功', data: newFeedback });
  } catch (error) {
    console.error('创建反馈错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const assignFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { assigneeId } = req.body;

    if (!assigneeId) {
      return res.status(400).json({ message: '请选择处理人' });
    }

    const feedback = await Feedback.findByPk(id);
    if (!feedback) {
      return res.status(404).json({ message: '反馈不存在' });
    }

    await feedback.update({
      assigneeId,
      status: 'assigned',
      assignedAt: new Date()
    });

    res.json({ message: '派单成功' });
  } catch (error) {
    console.error('派单错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const replyFeedback = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { id } = req.params;
    const { content, attachments, resolve } = req.body;

    if (!content) {
      await transaction.rollback();
      return res.status(400).json({ message: '回复内容不能为空' });
    }

    const feedback = await Feedback.findByPk(id, { transaction });
    if (!feedback) {
      await transaction.rollback();
      return res.status(404).json({ message: '反馈不存在' });
    }

    const reply = await Feedback.create({
      feedbackNo: await generateFeedbackNo(),
      feedbackType: 'other',
      tenantId: feedback.tenantId,
      title: `回复: ${feedback.title}`,
      content,
      attachments,
      parentId: feedback.id,
      status: 'resolved'
    }, { transaction });

    let updateData = { status: 'replied', repliedAt: new Date() };
    if (resolve) {
      updateData.status = 'resolved';
      updateData.resolvedAt = new Date();
    }
    
    await feedback.update(updateData, { transaction });

    const messageNo = await generateMessageNo();
    await Message.create({
      messageNo,
      messageType: 'property',
      senderType: 'user',
      senderId: req.user?.id,
      receiverType: 'tenant',
      receiverId: feedback.tenantId,
      title: `您的反馈已回复 - ${feedback.title}`,
      content: content.substring(0, 200),
      relatedType: 'feedback',
      relatedId: feedback.id,
      isRead: false,
      status: 'active'
    }, { transaction });

    await transaction.commit();

    res.json({ message: '回复成功' });
  } catch (error) {
    await transaction.rollback();
    console.error('回复反馈错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const createArrearsNotification = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { billIds, channels = ['sms', 'app'] } = req.body;

    const bills = await Bill.findAll({
      where: { 
        id: billIds,
        status: { [Op.in]: ['unpaid', 'partial_paid', 'overdue'] }
      },
      include: [
        { model: Tenant, as: 'billTenant', attributes: ['id', 'companyName', 'contactPerson', 'phone', 'email'] },
        { model: LeaseContract, as: 'contract' }
      ],
      transaction
    });

    if (bills.length === 0) {
      await transaction.rollback();
      return res.status(400).json({ message: '没有找到有效的欠款账单' });
    }

    const results = [];
    
    for (const bill of bills) {
      const tenant = bill.billTenant;
      if (!tenant) continue;

      const arrearsAmount = bill.unpaidAmount;
      const messageNo = await generateMessageNo();
      
      await Message.create({
        messageNo,
        messageType: 'bill',
        senderType: 'system',
        receiverType: 'tenant',
        receiverId: tenant.id,
        title: `欠款催缴通知 - 账单${bill.billNo}`,
        content: `尊敬的${tenant.companyName}，您的账单${bill.billNo}（${bill.billPeriod}）已产生欠款${arrearsAmount}元，请尽快缴纳。逾期将产生滞纳金。`,
        relatedType: 'bill',
        relatedId: bill.id,
        relatedData: {
          billNo: bill.billNo,
          billPeriod: bill.billPeriod,
          amount: bill.amount,
          unpaidAmount: arrearsAmount,
          dueDate: bill.dueDate
        },
        isRead: false,
        isPopup: true,
        requireConfirmation: true,
        status: 'active'
      }, { transaction });

      const notificationChannels = {};
      channels.forEach(ch => {
        notificationChannels[ch] = true;
      });

      const notificationNo = await generateNotificationNo();
      await Notification.create({
        notificationNo,
        notificationType: 'app_push',
        triggerType: 'auto_arrears',
        receiverType: 'tenant',
        receiverId: tenant.id,
        receiverInfo: {
          name: tenant.contactPerson || tenant.companyName,
          phone: tenant.phone,
          email: tenant.email
        },
        title: `欠款催缴通知`,
        content: `您的账单${bill.billNo}已产生欠款${arrearsAmount}元，请尽快缴纳。`,
        relatedType: 'bill',
        relatedId: bill.id,
        notificationChannels,
        status: 'pending'
      }, { transaction });

      results.push({
        tenantId: tenant.id,
        companyName: tenant.companyName,
        billNo: bill.billNo,
        arrearsAmount,
        messageSent: true
      });
    }

    await transaction.commit();

    res.json({ 
      message: `已为 ${results.length} 个账单创建催缴通知`, 
      data: results 
    });
  } catch (error) {
    await transaction.rollback();
    console.error('创建催缴通知错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getNotifications = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, notificationType, triggerType, status, receiverId } = req.query;
    
    const whereClause = {};
    
    if (notificationType) {
      whereClause.notificationType = notificationType;
    }
    
    if (triggerType) {
      whereClause.triggerType = triggerType;
    }
    
    if (status) {
      whereClause.status = status;
    }
    
    if (receiverId) {
      whereClause.receiverId = receiverId;
    }

    const { count, rows } = await Notification.findAndCountAll({
      where: whereClause,
      include: [
        { model: Tenant, as: 'receiverTenant', attributes: ['id', 'companyName'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json({
      data: rows,
      total: count,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(count / parseInt(pageSize))
    });
  } catch (error) {
    console.error('获取通知列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getMessageStats = async (req, res) => {
  try {
    const messageWhere = {};
    const feedbackWhere = {};
    const notificationWhere = {};

    if (req.user?.role === 'tenant' && req.user?.tenantId) {
      messageWhere.receiverType = 'tenant';
      messageWhere.receiverId = req.user.tenantId;
      
      feedbackWhere.tenantId = req.user.tenantId;
      
      notificationWhere.receiverType = 'tenant';
      notificationWhere.receiverId = req.user.tenantId;
    }

    const unreadCount = await Message.count({ where: { ...messageWhere, isRead: false } });
    const unconfirmedCount = await Message.count({ 
      where: { ...messageWhere, isConfirmed: false, requireConfirmation: true } 
    });
    
    const pendingFeedback = await Feedback.count({ where: { ...feedbackWhere, status: 'pending' } });
    const assignedFeedback = await Feedback.count({ where: { ...feedbackWhere, status: 'assigned' } });
    const processingFeedback = await Feedback.count({ where: { ...feedbackWhere, status: 'processing' } });
    
    const pendingNotification = await Notification.count({ where: { ...notificationWhere, status: 'pending' } });
    const failedNotification = await Notification.count({ where: { ...notificationWhere, status: 'failed' } });

    res.json({
      messages: {
        unread: unreadCount,
        unconfirmed: unconfirmedCount
      },
      feedbacks: {
        pending: pendingFeedback,
        assigned: assignedFeedback,
        processing: processingFeedback
      },
      notifications: {
        pending: pendingNotification,
        failed: failedNotification
      }
    });
  } catch (error) {
    console.error('获取消息统计错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

module.exports = {
  getAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  getMessages,
  markMessageRead,
  getFeedbacks,
  createFeedback,
  assignFeedback,
  replyFeedback,
  createArrearsNotification,
  getNotifications,
  getMessageStats,
  determineTargetUsers
};
