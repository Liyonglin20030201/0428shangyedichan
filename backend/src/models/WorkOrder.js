const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class WorkOrder extends Model {}

WorkOrder.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    orderNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '工单编号'
    },
    orderType: {
      type: DataTypes.ENUM('repair', 'cleaning', 'other'),
      allowNull: false,
      comment: '工单类型: repair-报修, cleaning-保洁, other-其他'
    },
    unitId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '单元ID'
    },
    tenantId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '租户ID'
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
      comment: '工单标题'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '工单描述'
    },
    priority: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
      allowNull: false,
      defaultValue: 'medium',
      comment: '优先级: low-低, medium-中, high-高, urgent-紧急'
    },
    status: {
      type: DataTypes.ENUM('pending', 'assigned', 'processing', 'completed', 'cancelled'),
      allowNull: false,
      defaultValue: 'pending',
      comment: '状态: pending-待处理, assigned-已派单, processing-处理中, completed-已完成, cancelled-已取消'
    },
    reporterId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '报告人ID'
    },
    assigneeId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '处理人ID'
    },
    estimatedTime: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '预计处理时间(小时)'
    },
    dueDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      comment: '要求完成日期'
    },
    completedDate: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '实际完成日期'
    },
    result: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '处理结果'
    },
    cost: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      comment: '费用'
    }
  },
  {
    sequelize,
    modelName: 'WorkOrder',
    tableName: 'work_orders',
    timestamps: true
  }
);

module.exports = WorkOrder;
