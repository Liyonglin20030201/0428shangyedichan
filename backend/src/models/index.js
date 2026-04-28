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

const ParkingSpace = require('./ParkingSpace');
const ParkingLease = require('./ParkingLease');
const ParkingTempRecord = require('./ParkingTempRecord');

const EnergyMeter = require('./EnergyMeter');
const EnergyReading = require('./EnergyReading');
const EnergyRate = require('./EnergyRate');
const EnergyAlert = require('./EnergyAlert');

const Announcement = require('./Announcement');
const Message = require('./Message');
const Feedback = require('./Feedback');
const Notification = require('./Notification');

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

// 租户与用户(租户账户): 一对多
Tenant.hasMany(User, { foreignKey: 'tenantId', as: 'tenantUsers' });
User.belongsTo(Tenant, { foreignKey: 'tenantId', as: 'tenant' });

// ==================== 停车管理关联 ====================

// 楼盘与车位: 一对多
Building.hasMany(ParkingSpace, { foreignKey: 'buildingId', as: 'parkingSpaces' });
ParkingSpace.belongsTo(Building, { foreignKey: 'buildingId', as: 'spaceBuilding' });

// 车位与月租绑定: 一对多
ParkingSpace.hasMany(ParkingLease, { foreignKey: 'parkingSpaceId', as: 'parkingLeases' });
ParkingLease.belongsTo(ParkingSpace, { foreignKey: 'parkingSpaceId', as: 'parkingSpace' });

// 租户与月租绑定: 一对多
Tenant.hasMany(ParkingLease, { foreignKey: 'tenantId', as: 'tenantParkingLeases' });
ParkingLease.belongsTo(Tenant, { foreignKey: 'tenantId', as: 'leaseTenant' });

// 车位与临时停车记录: 一对多
ParkingSpace.hasMany(ParkingTempRecord, { foreignKey: 'parkingSpaceId', as: 'tempRecords' });
ParkingTempRecord.belongsTo(ParkingSpace, { foreignKey: 'parkingSpaceId', as: 'parkingSpace' });

// ==================== 能耗管理关联 ====================

// 单元与表具: 一对多
Unit.hasMany(EnergyMeter, { foreignKey: 'unitId', as: 'energyMeters' });
EnergyMeter.belongsTo(Unit, { foreignKey: 'unitId', as: 'meterUnit' });

// 租户与表具: 一对多(可选)
Tenant.hasMany(EnergyMeter, { foreignKey: 'tenantId', as: 'tenantEnergyMeters' });
EnergyMeter.belongsTo(Tenant, { foreignKey: 'tenantId', as: 'meterTenant' });

// 表具与抄表记录: 一对多
EnergyMeter.hasMany(EnergyReading, { foreignKey: 'meterId', as: 'readings' });
EnergyReading.belongsTo(EnergyMeter, { foreignKey: 'meterId', as: 'meter' });

// 抄表记录与账单: 多对一
Bill.hasMany(EnergyReading, { foreignKey: 'billId', as: 'energyReadings' });
EnergyReading.belongsTo(Bill, { foreignKey: 'billId', as: 'readingBill' });

// 表具与能耗告警: 一对多
EnergyMeter.hasMany(EnergyAlert, { foreignKey: 'meterId', as: 'alerts' });
EnergyAlert.belongsTo(EnergyMeter, { foreignKey: 'meterId', as: 'meter' });

// 抄表记录与能耗告警: 多对一
EnergyReading.hasMany(EnergyAlert, { foreignKey: 'readingId', as: 'readingAlerts' });
EnergyAlert.belongsTo(EnergyReading, { foreignKey: 'readingId', as: 'reading' });

// 能耗告警与工单: 多对一
WorkOrder.hasMany(EnergyAlert, { foreignKey: 'workOrderId', as: 'energyAlerts' });
EnergyAlert.belongsTo(WorkOrder, { foreignKey: 'workOrderId', as: 'workOrder' });

// 用户(解决人)与能耗告警: 一对多
User.hasMany(EnergyAlert, { foreignKey: 'resolvedBy', as: 'resolvedAlerts' });
EnergyAlert.belongsTo(User, { foreignKey: 'resolvedBy', as: 'resolver' });

// 抄表记录与用户(抄表人): 多对一
User.hasMany(EnergyReading, { foreignKey: 'operatorId', as: 'operatorReadings' });
EnergyReading.belongsTo(User, { foreignKey: 'operatorId', as: 'operator' });

// ==================== 公告沟通关联 ====================

// 用户(发布人)与公告: 一对多
User.hasMany(Announcement, { foreignKey: 'authorId', as: 'announcements' });
Announcement.belongsTo(User, { foreignKey: 'authorId', as: 'author' });

// 消息关联(自引用，用于回复)
Message.hasMany(Message, { foreignKey: 'parentId', as: 'replies' });
Message.belongsTo(Message, { foreignKey: 'parentId', as: 'parent' });

// 用户与消息(发送者): 一对多
User.hasMany(Message, { foreignKey: 'senderId', as: 'sentMessages' });
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });

// 用户与消息(接收者): 一对多
User.hasMany(Message, { foreignKey: 'receiverId', as: 'receivedMessages' });
Message.belongsTo(User, { foreignKey: 'receiverId', as: 'receiverUser' });

// 租户与消息(接收者): 一对多
Tenant.hasMany(Message, { foreignKey: 'receiverId', as: 'tenantMessages' });
Message.belongsTo(Tenant, { foreignKey: 'receiverId', as: 'receiverTenant' });

// 公告与消息: 一对多
Announcement.hasMany(Message, { foreignKey: 'relatedId', constraints: false, as: 'announcementMessages' });

// 租户与反馈: 一对多
Tenant.hasMany(Feedback, { foreignKey: 'tenantId', as: 'feedbacks' });
Feedback.belongsTo(Tenant, { foreignKey: 'tenantId', as: 'feedbackTenant' });

// 单元与反馈: 一对多
Unit.hasMany(Feedback, { foreignKey: 'unitId', as: 'unitFeedbacks' });
Feedback.belongsTo(Unit, { foreignKey: 'unitId', as: 'feedbackUnit' });

// 用户(处理人)与反馈: 一对多
User.hasMany(Feedback, { foreignKey: 'assigneeId', as: 'assignedFeedbacks' });
Feedback.belongsTo(User, { foreignKey: 'assigneeId', as: 'assignee' });

// 反馈与工单: 多对一
WorkOrder.hasMany(Feedback, { foreignKey: 'workOrderId', as: 'feedbackWorkOrders' });
Feedback.belongsTo(WorkOrder, { foreignKey: 'workOrderId', as: 'workOrder' });

// 反馈自引用(回复)
Feedback.hasMany(Feedback, { foreignKey: 'parentId', as: 'feedbackReplies' });
Feedback.belongsTo(Feedback, { foreignKey: 'parentId', as: 'parentFeedback' });

// 消息与通知: 一对多
Message.hasMany(Notification, { foreignKey: 'messageId', as: 'notifications' });
Notification.belongsTo(Message, { foreignKey: 'messageId', as: 'message' });

// 公告与通知: 一对多
Announcement.hasMany(Notification, { foreignKey: 'announcementId', as: 'announcementNotifications' });
Notification.belongsTo(Announcement, { foreignKey: 'announcementId', as: 'announcement' });

// 用户与通知(接收者): 一对多
User.hasMany(Notification, { foreignKey: 'receiverId', as: 'userNotifications' });
Notification.belongsTo(User, { foreignKey: 'receiverId', as: 'receiverUser' });

// 租户与通知(接收者): 一对多
Tenant.hasMany(Notification, { foreignKey: 'receiverId', as: 'tenantNotifications' });
Notification.belongsTo(Tenant, { foreignKey: 'receiverId', as: 'receiverTenant' });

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
  WorkOrder,
  ParkingSpace,
  ParkingLease,
  ParkingTempRecord,
  EnergyMeter,
  EnergyReading,
  EnergyRate,
  EnergyAlert,
  Announcement,
  Message,
  Feedback,
  Notification
};
