const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Message extends Model {}

Message.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    messageNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '消息编号'
    },
    messageType: {
      type: DataTypes.ENUM('system', 'property', 'tenant', 'bill', 'work_order', 'parking', 'announcement'),
      allowNull: false,
      defaultValue: 'system',
      comment: '消息类型'
    },
    senderType: {
      type: DataTypes.ENUM('user', 'tenant', 'system'),
      allowNull: false,
      defaultValue: 'system',
      comment: '发送者类型'
    },
    senderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '发送者ID'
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
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: '消息标题'
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: '消息内容'
    },
    relatedType: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '关联类型: bill, work_order, contract, parking, etc.'
    },
    relatedId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联ID'
    },
    relatedData: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '关联数据(JSON)'
    },
    isRead: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: '是否已读'
    },
    readAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '阅读时间'
    },
    isPopup: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: '是否强制弹窗'
    },
    requireConfirmation: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: '是否需要确认'
    },
    isConfirmed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: '是否已确认'
    },
    confirmedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '确认时间'
    },
    notificationChannels: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '通知渠道: {sms: true, email: true, app: true, wechat: true}'
    },
    notificationsSent: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '已发送的通知记录'
    },
    parentId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '父消息ID(用于回复)'
    },
    status: {
      type: DataTypes.ENUM('active', 'archived', 'deleted'),
      allowNull: false,
      defaultValue: 'active',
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
    modelName: 'Message',
    tableName: 'messages',
    timestamps: true
  }
);

module.exports = Message;
