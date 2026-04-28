const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Floor extends Model {}

Floor.init(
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
    floorNumber: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '楼层号'
    },
    floorName: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '楼层名称(如: 1F, 2F)'
    },
    totalUnits: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: '该楼层单元总数'
    },
    availableUnits: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: '可用单元数'
    },
    totalArea: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: '总面积(平方米)'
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
    modelName: 'Floor',
    tableName: 'floors',
    timestamps: true
  }
);

module.exports = Floor;
