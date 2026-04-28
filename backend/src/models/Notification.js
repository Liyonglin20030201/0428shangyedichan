const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Notification extends Model {}

Notification.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    notificationNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '通知编号'
    },
    notificationType: {
      type: DataTypes.ENUM('sms', 'email', 'app_push', 'wechat', 'system'),
      allowNull: false,
      comment: '通知类型: sms-短信, email-邮件, app_push-App推送, wechat-微信, system-系统消息'
    },
    triggerType: {
      type: DataTypes.ENUM('manual', 'auto_arrears', 'auto_bill', 'auto_contract', 'auto_work_order', 'auto_alert', 'auto_announcement'),
      allowNull: false,
      defaultValue: 'manual',
      comment: '触发类型'
    },
    messageId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联消息ID'
    },
    announcementId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联公告ID'
    },
    receiverType: {
      type: DataTypes.ENUM('user', 'tenant'),
      allowNull: false,
      comment: '接收者类型'
    },
    receiverId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '接收者ID'
    },
    receiverInfo: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '接收者信息: {name, phone, email, openid}'
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: '标题'
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: '内容'
    },
    templateCode: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '模板编码(短信/邮件)'
    },
    templateParams: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '模板参数'
    },
    relatedType: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '关联类型'
    },
    relatedId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联ID'
    },
    relatedData: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '关联数据'
    },
    scheduledAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '计划发送时间'
    },
    sentAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '实际发送时间'
    },
    deliveredAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '送达时间'
    },
    readAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '阅读时间'
    },
    isSent: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: '是否已发送'
    },
    isDelivered: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: '是否已送达'
    },
    isRead: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: '是否已读'
    },
    isFailed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: '是否发送失败'
    },
    failedReason: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: '失败原因'
    },
    retryCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: '重试次数'
    },
    externalMessageId: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: '第三方消息ID'
    },
    responseData: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '第三方响应数据'
    },
    status: {
      type: DataTypes.ENUM('pending', 'queued', 'sending', 'sent', 'delivered', 'read', 'failed', 'cancelled'),
      allowNull: false,
      defaultValue: 'pending',
      comment: '状态'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'Notification',
    tableName: 'notifications',
    timestamps: true
  }
);

module.exports = Notification;
