const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class LeaseContract extends Model {}

LeaseContract.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    contractNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '合同编号'
    },
    tenantId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '租户ID'
    },
    unitId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '单元ID'
    },
    startDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: '开始日期'
    },
    endDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: '结束日期'
    },
    monthlyRent: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      comment: '月租金'
    },
    deposit: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      comment: '押金'
    },
    paymentMethod: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '付款方式: 月付、季付、半年付、年付'
    },
    paymentDays: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 5,
      comment: '每月付款天数'
    },
    status: {
      type: DataTypes.ENUM('pending', 'active', 'expired', 'terminated', 'renewed'),
      allowNull: false,
      defaultValue: 'active',
      comment: '状态: pending-待执行, active-生效中, expired-已到期, terminated-已解约, renewed-已续约'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '合同备注'
    }
  },
  {
    sequelize,
    modelName: 'LeaseContract',
    tableName: 'lease_contracts',
    timestamps: true
  }
);

module.exports = LeaseContract;
