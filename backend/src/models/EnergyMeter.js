const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class EnergyMeter extends Model {}

EnergyMeter.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    meterNo: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      comment: '表具编号'
    },
    meterType: {
      type: DataTypes.ENUM('electricity', 'water', 'gas'),
      allowNull: false,
      comment: '表具类型: electricity-电表, water-水表, gas-燃气表'
    },
    unitId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '关联单元ID'
    },
    tenantId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联租户ID'
    },
    location: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: '安装位置'
    },
    initialReading: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      defaultValue: 0,
      comment: '初始读数'
    },
    currentReading: {
      type: DataTypes.DECIMAL(12, 4),
      allowNull: false,
      defaultValue: 0,
      comment: '当前读数'
    },
    multiplier: {
      type: DataTypes.DECIMAL(10, 4),
      allowNull: false,
      defaultValue: 1,
      comment: '倍率'
    },
    installDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      comment: '安装日期'
    },
    lastCheckDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      comment: '上次校验日期'
    },
    nextCheckDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      comment: '下次校验日期'
    },
    rateType: {
      type: DataTypes.ENUM('flat', 'tiered', 'time_of_use'),
      allowNull: false,
      defaultValue: 'flat',
      comment: '计费方式: flat-单一单价, tiered-阶梯计价, time_of_use-分时计价'
    },
    flatRate: {
      type: DataTypes.DECIMAL(10, 4),
      allowNull: true,
      comment: '单一单价(元/单位)'
    },
    tieredRateId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '阶梯单价配置ID'
    },
    unit: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'kWh',
      comment: '计量单位: kWh-度(电), m³-立方米(水/气)'
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive', 'maintenance', 'replaced'),
      allowNull: false,
      defaultValue: 'active',
      comment: '状态: active-在用, inactive-停用, maintenance-维护中, replaced-已更换'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'EnergyMeter',
    tableName: 'energy_meters',
    timestamps: true
  }
);

module.exports = EnergyMeter;
