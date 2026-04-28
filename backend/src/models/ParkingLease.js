const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class ParkingLease extends Model {}

ParkingLease.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    leaseNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '车位租赁编号'
    },
    parkingSpaceId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '车位ID'
    },
    tenantId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '租户ID'
    },
    plateNumber: {
      type: DataTypes.STRING(20),
      allowNull: false,
      comment: '车牌号'
    },
    plateNumbers: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '多车牌号列表(JSON数组)'
    },
    startDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: '租赁开始日期'
    },
    endDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: '租赁结束日期'
    },
    monthlyFee: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
      comment: '月租费用'
    },
    paymentMethod: {
      type: DataTypes.ENUM('monthly', 'quarterly', 'yearly'),
      allowNull: false,
      defaultValue: 'monthly',
      comment: '缴费方式: monthly-月付, quarterly-季付, yearly-年付'
    },
    status: {
      type: DataTypes.ENUM('active', 'expired', 'terminated', 'pending'),
      allowNull: false,
      defaultValue: 'active',
      comment: '状态: active-生效中, expired-已到期, terminated-已解约, pending-待生效'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'ParkingLease',
    tableName: 'parking_leases',
    timestamps: true
  }
);

module.exports = ParkingLease;
