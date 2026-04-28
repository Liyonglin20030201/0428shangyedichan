const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Announcement extends Model {}

Announcement.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    announcementNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '公告编号'
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: '公告标题'
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: '公告内容'
    },
    summary: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: '摘要'
    },
    announcementType: {
      type: DataTypes.ENUM('system', 'property', 'emergency', 'activity'),
      allowNull: false,
      defaultValue: 'property',
      comment: '公告类型: system-系统, property-物业, emergency-紧急, activity-活动'
    },
    priority: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
      allowNull: false,
      defaultValue: 'medium',
      comment: '优先级'
    },
    targetType: {
      type: DataTypes.ENUM('all', 'building', 'floor', 'unit', 'tenant'),
      allowNull: false,
      defaultValue: 'all',
      comment: '目标范围: all-全部, building-楼盘, floor-楼层, unit-单元, tenant-租户'
    },
    targetIds: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '目标ID列表(JSON数组)'
    },
    publishDate: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: '发布时间'
    },
    expireDate: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '过期时间'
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
    confirmCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: '已确认人数'
    },
    totalTargetCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '目标总人数'
    },
    viewCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: '查看次数'
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '附件列表(JSON)'
    },
    authorId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '发布人ID'
    },
    status: {
      type: DataTypes.ENUM('draft', 'pending', 'published', 'withdrawn', 'expired'),
      allowNull: false,
      defaultValue: 'draft',
      comment: '状态: draft-草稿, pending-待审核, published-已发布, withdrawn-已撤回, expired-已过期'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'Announcement',
    tableName: 'announcements',
    timestamps: true
  }
);

module.exports = Announcement;
