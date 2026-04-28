const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class ParkingTempRecord extends Model {}

ParkingTempRecord.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    recordNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '记录编号'
    },
    parkingSpaceId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '车位ID(非固定车位可为空)'
    },
    plateNumber: {
      type: DataTypes.STRING(20),
      allowNull: false,
      comment: '车牌号'
    },
    enterTime: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: '入场时间'
    },
    exitTime: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '出场时间'
    },
    enterOperatorId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '入场操作人ID'
    },
    exitOperatorId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '出场操作人ID'
    },
    freeMinutes: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 30,
      comment: '免费时长(分钟)'
    },
    feePerHour: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      comment: '单价(元/小时)'
    },
    maxDailyFee: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: '单日最高费用'
    },
    totalMinutes: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '停车总时长(分钟)'
    },
    chargeableMinutes: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '计费时长(分钟)'
    },
    totalAmount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      comment: '总费用'
    },
    discountAmount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      defaultValue: 0,
      comment: '优惠金额'
    },
    actualAmount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      comment: '实际应付金额'
    },
    paidAmount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      defaultValue: 0,
      comment: '已付金额'
    },
    paymentMethod: {
      type: DataTypes.ENUM('qr_code', 'cash', 'card', 'monthly', 'free'),
      allowNull: true,
      comment: '支付方式: qr_code-扫码, cash-现金, card-刷卡, monthly-月租抵扣, free-免费'
    },
    paymentTime: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '支付时间'
    },
    qrCodeData: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '缴费二维码数据(URL或base64)'
    },
    qrCodeExpireTime: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '二维码过期时间'
    },
    status: {
      type: DataTypes.ENUM('parking', 'pending_payment', 'paid', 'exited', 'cancelled'),
      allowNull: false,
      defaultValue: 'parking',
      comment: '状态: parking-停车中, pending_payment-待缴费, paid-已缴费, exited-已出场, cancelled-已取消'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'ParkingTempRecord',
    tableName: 'parking_temp_records',
    timestamps: true
  }
);

module.exports = ParkingTempRecord;
