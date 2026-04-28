const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Unit extends Model {}

Unit.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    buildingId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '所属楼盘ID'
    },
    floorId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '所属楼层ID'
    },
    unitNumber: {
      type: DataTypes.STRING(20),
      allowNull: false,
      comment: '单元编号'
    },
    area: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: '面积(平方米)'
    },
    unitType: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '单元类型: 办公室、商铺等'
    },
    rentPerSqm: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: '每平方米租金(元/月)'
    },
    monthlyRent: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: true,
      comment: '月租金(元)'
    },
    status: {
      type: DataTypes.ENUM('vacant', 'occupied', 'reserved', 'maintenance'),
      allowNull: false,
      defaultValue: 'vacant',
      comment: '状态: vacant-空置, occupied-已出租, reserved-预留, maintenance-维护中'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '描述'
    }
  },
  {
    sequelize,
    modelName: 'Unit',
    tableName: 'units',
    timestamps: true
  }
);

module.exports = Unit;
