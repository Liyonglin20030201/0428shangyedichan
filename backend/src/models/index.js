const sequelize = require('../config/database');

const User = require('./User');
const Building = require('./Building');
const Floor = require('./Floor');
const Unit = require('./Unit');
const Tenant = require('./Tenant');
const LeaseContract = require('./LeaseContract');
const Bill = require('./Bill');
const Payment = require('./Payment');
const Invoice = require('./Invoice');
const WorkOrder = require('./WorkOrder');

// 模型关联关系

// 楼盘与楼层: 一对多
Building.hasMany(Floor, { foreignKey: 'buildingId', as: 'floors' });
Floor.belongsTo(Building, { foreignKey: 'buildingId', as: 'building' });

// 楼层与单元: 一对多
Floor.hasMany(Unit, { foreignKey: 'floorId', as: 'units' });
Unit.belongsTo(Floor, { foreignKey: 'floorId', as: 'floor' });

// 楼盘与单元: 一对多
Building.hasMany(Unit, { foreignKey: 'buildingId', as: 'buildingUnits' });
Unit.belongsTo(Building, { foreignKey: 'buildingId', as: 'unitBuilding' });

// 租户与合同: 一对多
Tenant.hasMany(LeaseContract, { foreignKey: 'tenantId', as: 'contracts' });
LeaseContract.belongsTo(Tenant, { foreignKey: 'tenantId', as: 'tenant' });

// 单元与合同: 一对多
Unit.hasMany(LeaseContract, { foreignKey: 'unitId', as: 'unitContracts' });
LeaseContract.belongsTo(Unit, { foreignKey: 'unitId', as: 'unit' });

// 合同与账单: 一对多
LeaseContract.hasMany(Bill, { foreignKey: 'contractId', as: 'bills' });
Bill.belongsTo(LeaseContract, { foreignKey: 'contractId', as: 'contract' });

// 租户与账单: 一对多
Tenant.hasMany(Bill, { foreignKey: 'tenantId', as: 'tenantBills' });
Bill.belongsTo(Tenant, { foreignKey: 'tenantId', as: 'billTenant' });

// 账单与付款记录: 一对多
Bill.hasMany(Payment, { foreignKey: 'billId', as: 'payments' });
Payment.belongsTo(Bill, { foreignKey: 'billId', as: 'bill' });

// 合同与付款记录: 一对多
LeaseContract.hasMany(Payment, { foreignKey: 'contractId', as: 'contractPayments' });
Payment.belongsTo(LeaseContract, { foreignKey: 'contractId', as: 'paymentContract' });

// 租户与付款记录: 一对多
Tenant.hasMany(Payment, { foreignKey: 'tenantId', as: 'tenantPayments' });
Payment.belongsTo(Tenant, { foreignKey: 'tenantId', as: 'paymentTenant' });

// 付款记录与发票: 一对多
Payment.hasMany(Invoice, { foreignKey: 'paymentId', as: 'invoices' });
Invoice.belongsTo(Payment, { foreignKey: 'paymentId', as: 'payment' });

// 账单与发票: 一对多
Bill.hasMany(Invoice, { foreignKey: 'billId', as: 'billInvoices' });
Invoice.belongsTo(Bill, { foreignKey: 'billId', as: 'invoiceBill' });

// 租户与发票: 一对多
Tenant.hasMany(Invoice, { foreignKey: 'tenantId', as: 'tenantInvoices' });
Invoice.belongsTo(Tenant, { foreignKey: 'tenantId', as: 'invoiceTenant' });

// 单元与工单: 一对多
Unit.hasMany(WorkOrder, { foreignKey: 'unitId', as: 'unitOrders' });
WorkOrder.belongsTo(Unit, { foreignKey: 'unitId', as: 'orderUnit' });

// 租户与工单: 一对多
Tenant.hasMany(WorkOrder, { foreignKey: 'tenantId', as: 'tenantOrders' });
WorkOrder.belongsTo(Tenant, { foreignKey: 'tenantId', as: 'orderTenant' });

// 用户(操作人)与付款记录: 一对多
User.hasMany(Payment, { foreignKey: 'operatorId', as: 'operatorPayments' });
Payment.belongsTo(User, { foreignKey: 'operatorId', as: 'operator' });

// 用户(操作人)与发票: 一对多
User.hasMany(Invoice, { foreignKey: 'operatorId', as: 'operatorInvoices' });
Invoice.belongsTo(User, { foreignKey: 'operatorId', as: 'invoiceOperator' });

// 用户(报告人)与工单: 一对多
User.hasMany(WorkOrder, { foreignKey: 'reporterId', as: 'reporterOrders' });
WorkOrder.belongsTo(User, { foreignKey: 'reporterId', as: 'reporter' });

// 用户(处理人)与工单: 一对多
User.hasMany(WorkOrder, { foreignKey: 'assigneeId', as: 'assigneeOrders' });
WorkOrder.belongsTo(User, { foreignKey: 'assigneeId', as: 'assignee' });

module.exports = {
  sequelize,
  User,
  Building,
  Floor,
  Unit,
  Tenant,
  LeaseContract,
  Bill,
  Payment,
  Invoice,
  WorkOrder
};
