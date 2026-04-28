const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Bill extends Model {}

Bill.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    billNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '账单编号'
    },
    contractId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '合同ID'
    },
    tenantId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '租户ID'
    },
    billType: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '账单类型: rent-租金, property_fee-物业费, parking_fee-停车费, energy_fee-能耗费, other-其他'
    },
    billPeriod: {
      type: DataTypes.STRING(20),
      allowNull: true,
      comment: '账单周期: 如 2024-01'
    },
    billDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: '账单日期'
    },
    dueDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: '到期日期'
    },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      comment: '金额'
    },
    paidAmount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      defaultValue: 0,
      comment: '已付金额'
    },
    unpaidAmount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      defaultValue: 0,
      comment: '未付金额'
    },
    status: {
      type: DataTypes.ENUM('unpaid', 'partial_paid', 'paid', 'overdue'),
      allowNull: false,
      defaultValue: 'unpaid',
      comment: '状态: unpaid-未付, partial_paid-部分支付, paid-已支付, overdue-逾期'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'Bill',
    tableName: 'bills',
    timestamps: true
  }
);

module.exports = Bill;
