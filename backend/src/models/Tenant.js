const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

class Tenant extends Model {}

Tenant.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    companyName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: '公司名称'
    },
    contactPerson: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '联系人'
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
      comment: '联系电话'
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: '邮箱'
    },
    businessLicense: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '营业执照号'
    },
    industry: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '所属行业'
    },
    address: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: '地址'
    },
    status: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 1,
      comment: '状态: 1-正常, 0-禁用'
    }
  },
  {
    sequelize,
    modelName: 'Tenant',
    tableName: 'tenants',
    timestamps: true
  }
);

module.exports = Tenant;
