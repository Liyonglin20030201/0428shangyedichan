const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class ParkingSpace extends Model {}

ParkingSpace.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    buildingId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '楼盘ID'
    },
    spaceNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '车位编号'
    },
    spaceType: {
      type: DataTypes.ENUM('indoor', 'outdoor', 'underground', 'mechanical'),
      allowNull: false,
      defaultValue: 'indoor',
      comment: '车位类型: indoor-室内, outdoor-室外, underground-地下, mechanical-机械'
    },
    location: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: '车位位置描述'
    },
    area: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: '车位面积(平方米)'
    },
    monthlyFee: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
      comment: '月租费用(元/月)'
    },
    tempFeePerHour: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      comment: '临时停车费(元/小时)'
    },
    tempFreeMinutes: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 30,
      comment: '临时停车免费时长(分钟)'
    },
    tempMaxDailyFee: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: '临时停车单日最高费用'
    },
    status: {
      type: DataTypes.ENUM('vacant', 'occupied_monthly', 'occupied_temp', 'maintenance', 'reserved'),
      allowNull: false,
      defaultValue: 'vacant',
      comment: '状态: vacant-空置, occupied_monthly-月租占用, occupied_temp-临停占用, maintenance-维护中, reserved-预约中'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'ParkingSpace',
    tableName: 'parking_spaces',
    timestamps: true,
    indexes: [
      { unique: true, fields: ['buildingId', 'spaceNo'] }
    ]
  }
);

module.exports = ParkingSpace;
