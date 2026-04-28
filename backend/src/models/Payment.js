const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Payment extends Model {}

Payment.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    paymentNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '付款编号'
    },
    billId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '账单ID'
    },
    contractId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '合同ID'
    },
    tenantId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '租户ID'
    },
    paymentDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: '付款日期'
    },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      comment: '付款金额'
    },
    paymentMethod: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '付款方式: bank_transfer-银行转账, cash-现金, alipay-支付宝, wechat-微信等'
    },
    transactionNo: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: '交易流水号'
    },
    operatorId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '操作人ID'
    },
    status: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 1,
      comment: '状态: 1-有效, 0-已撤销'
    },
    remark: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'Payment',
    tableName: 'payments',
    timestamps: true
  }
);

module.exports = Payment;
