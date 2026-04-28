const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class EnergyReading extends Model {}

EnergyReading.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    readingNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '抄表记录编号'
    },
    meterId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '表具ID'
    },
    readingDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: '抄表日期'
    },
    readingType: {
      type: DataTypes.ENUM('regular', 'manual', 'estimated', 'final'),
      allowNull: false,
      defaultValue: 'regular',
      comment: '抄表类型: regular-常规, manual-人工, estimated-预估, final-结算'
    },
    previousReading: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      comment: '上次读数'
    },
    currentReading: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      comment: '本次读数'
    },
    usage: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      comment: '用量(当前读数-上次读数)'
    },
    multiplier: {
      type: DataTypes.DECIMAL(10, 4),
      allowNull: false,
      defaultValue: 1,
      comment: '倍率'
    },
    actualUsage: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      comment: '实际用量(用量*倍率)'
    },
    unitPrice: {
      type: DataTypes.DECIMAL(10, 4),
      allowNull: false,
      comment: '单价'
    },
    totalAmount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      comment: '总金额'
    },
    tieredDetails: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '阶梯计价详情(JSON)'
    },
    isBilled: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: '是否已生成账单'
    },
    billId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联账单ID'
    },
    operatorId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '抄表人ID'
    },
    isAbnormal: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: '是否异常'
    },
    abnormalReason: {
      type: DataTypes.STRING(200),
      allowNull: true,
      comment: '异常原因'
    },
    workOrderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联排查工单ID'
    },
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'billed', 'cancelled'),
      allowNull: false,
      defaultValue: 'pending',
      comment: '状态: pending-待确认, confirmed-已确认, billed-已出账, cancelled-已取消'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'EnergyReading',
    tableName: 'energy_readings',
    timestamps: true
  }
);

module.exports = EnergyReading;
