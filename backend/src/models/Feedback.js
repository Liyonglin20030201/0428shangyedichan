const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Feedback extends Model {}

Feedback.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    feedbackNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '反馈编号'
    },
    feedbackType: {
      type: DataTypes.ENUM('complaint', 'suggestion', 'consult', 'praise', 'other'),
      allowNull: false,
      defaultValue: 'consult',
      comment: '反馈类型: complaint-投诉, suggestion-建议, consult-咨询, praise-表扬, other-其他'
    },
    tenantId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '租户ID'
    },
    unitId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '单元ID'
    },
    contactPerson: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '联系人'
    },
    contactPhone: {
      type: DataTypes.STRING(20),
      allowNull: true,
      comment: '联系电话'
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
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '附件列表(JSON)'
    },
    priority: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
      allowNull: false,
      defaultValue: 'medium',
      comment: '优先级'
    },
    assigneeId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '处理人ID'
    },
    status: {
      type: DataTypes.ENUM('pending', 'assigned', 'processing', 'replied', 'resolved', 'closed'),
      allowNull: false,
      defaultValue: 'pending',
      comment: '状态: pending-待处理, assigned-已派单, processing-处理中, replied-已回复, resolved-已解决, closed-已关闭'
    },
    assignedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '派单时间'
    },
    repliedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '回复时间'
    },
    resolvedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '解决时间'
    },
    closedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '关闭时间'
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '满意度评分(1-5)'
    },
    ratingComment: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '评分备注'
    },
    workOrderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联工单ID'
    },
    parentId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '父反馈ID(用于回复)'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'Feedback',
    tableName: 'feedbacks',
    timestamps: true
  }
);

module.exports = Feedback;
