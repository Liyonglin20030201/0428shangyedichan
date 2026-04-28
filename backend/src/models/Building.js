const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Building extends Model {}

Building.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: '楼盘名称'
    },
    address: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: '地址'
    },
    totalFloors: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      comment: '总楼层数'
    },
    totalUnits: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '总单元数'
    },
    buildingType: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '建筑类型: 写字楼、商业综合体等'
    },
    builtYear: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '建成年份'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '描述'
    },
    status: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 1,
      comment: '状态: 1-启用, 0-停用'
    }
  },
  {
    sequelize,
    modelName: 'Building',
    tableName: 'buildings',
    timestamps: true
  }
);

module.exports = Building;
