const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class EnergyRate extends Model {}

EnergyRate.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    rateName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: '费率名称'
    },
    energyType: {
      type: DataTypes.ENUM('electricity', 'water', 'gas'),
      allowNull: false,
      comment: '能源类型: electricity-电, water-水, gas-燃气'
    },
    rateType: {
      type: DataTypes.ENUM('tiered', 'time_of_use'),
      allowNull: false,
      comment: '费率类型: tiered-阶梯, time_of_use-分时'
    },
    tiers: {
      type: DataTypes.JSON,
      allowNull: false,
      comment: '阶梯配置(JSON数组)'
    },
    timeSlots: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: '分时配置(JSON数组,分时计价专用)'
    },
    effectiveDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: '生效日期'
    },
    expireDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      comment: '失效日期'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: '是否启用'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '备注'
    }
  },
  {
    sequelize,
    modelName: 'EnergyRate',
    tableName: 'energy_rates',
    timestamps: true
  }
);

module.exports = EnergyRate;
