const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Invoice extends Model {}

Invoice.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    invoiceNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '发票号码'
    },
    paymentId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '付款记录ID'
    },
    billId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '账单ID'
    },
    tenantId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '租户ID'
    },
    invoiceType: {
      type: DataTypes.ENUM('special', 'normal'),
      allowNull: false,
      defaultValue: 'normal',
      comment: '发票类型: special-专票, normal-普票'
    },
    invoiceAmount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      comment: '发票金额'
    },
    taxAmount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      comment: '税额'
    },
    invoiceDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: '开票日期'
    },
    invoiceTitle: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: '发票抬头'
    },
    taxNo: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '税号'
    },
    addressPhone: {
      type: DataTypes.STRING(200),
      allowNull: true,
      comment: '地址电话'
    },
    bankAccount: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: '开户行及账号'
    },
    items: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '发票明细(JSON格式)'
    },
    status: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 1,
      comment: '状态: 1-有效, 0-作废'
    },
    operatorId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '操作人ID'
    },
    remark: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'Invoice',
    tableName: 'invoices',
    timestamps: true
  }
);

module.exports = Invoice;
