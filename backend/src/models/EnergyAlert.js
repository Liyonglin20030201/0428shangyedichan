const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class EnergyAlert extends Model {}

EnergyAlert.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    alertNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '告警编号'
    },
    meterId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '表具ID'
    },
    readingId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '抄表记录ID'
    },
    alertType: {
      type: DataTypes.ENUM('usage_spike', 'usage_drop', 'negative_usage', 'abnormal_reading', 'threshold_exceed'),
      allowNull: false,
      comment: '告警类型: usage_spike-用量突增, usage_drop-用量突降, negative_usage-负用量, abnormal_reading-读数异常, threshold_exceed-阈值超标'
    },
    alertLevel: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
      allowNull: false,
      defaultValue: 'medium',
      comment: '告警级别'
    },
    previousPeriod: {
      type: DataTypes.STRING(20),
      allowNull: true,
      comment: '上期周期'
    },
    previousUsage: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: true,
      comment: '上期用量'
    },
    currentPeriod: {
      type: DataTypes.STRING(20),
      allowNull: true,
      comment: '本期周期'
    },
    currentUsage: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      comment: '本期用量'
    },
    changeRate: {
      type: DataTypes.DECIMAL(8, 4),
      allowNull: true,
      comment: '变化率(%)'
    },
    threshold: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: true,
      comment: '阈值'
    },
    alertMessage: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: '告警消息'
    },
    workOrderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联排查工单ID'
    },
    workOrderCreated: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: '是否已创建排查工单'
    },
    status: {
      type: DataTypes.ENUM('pending', 'investigating', 'resolved', 'dismissed'),
      allowNull: false,
      defaultValue: 'pending',
      comment: '状态: pending-待处理, investigating-排查中, resolved-已解决, dismissed-已忽略'
    },
    resolvedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '解决时间'
    },
    resolvedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '解决人ID'
    },
    resolutionNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '解决说明'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'EnergyAlert',
    tableName: 'energy_alerts',
    timestamps: true
  }
);

module.exports = EnergyAlert;
