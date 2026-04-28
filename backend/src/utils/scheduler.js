const cron = require('node-cron');
const { Bill, Tenant, Message, Notification, User, LeaseContract } = require('../models');
const { Op } = require('sequelize');

const generateMessageNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  const count = await Message.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(year, date.getMonth(), 1), new Date(year, date.getMonth() + 1, 0)]
      }
    }
  });
  
  return `XX${year}${month}${String(count + 1).padStart(6, '0')}`;
};

const generateNotificationNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  const count = await Notification.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(date.getFullYear(), date.getMonth(), date.getDate()), new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)]
      }
    }
  });
  
  return `TZ${year}${month}${day}${String(count + 1).padStart(4, '0')}`;
};

const sendArrearsNotification = async (bill) => {
  try {
    const tenant = bill.billTenant;
    if (!tenant) return false;

    const arrearsAmount = parseFloat(bill.unpaidAmount || bill.amount);
    const messageNo = await generateMessageNo();
    
    await Message.create({
      messageNo,
      messageType: 'bill',
      senderType: 'system',
      receiverType: 'tenant',
      receiverId: tenant.id,
      title: `欠款催缴通知 - 账单${bill.billNo}`,
      content: `尊敬的${tenant.companyName}，您的账单${bill.billNo}（${bill.billPeriod}）已产生欠款${arrearsAmount}元，请尽快缴纳。逾期将产生滞纳金。`,
      relatedType: 'bill',
      relatedId: bill.id,
      relatedData: {
        billNo: bill.billNo,
        billPeriod: bill.billPeriod,
        amount: parseFloat(bill.amount),
        unpaidAmount: arrearsAmount,
        dueDate: bill.dueDate
      },
      isRead: false,
      isPopup: true,
      requireConfirmation: true,
      status: 'active'
    });

    const notificationNo = await generateNotificationNo();
    await Notification.create({
      notificationNo,
      notificationType: 'app_push',
      triggerType: 'auto_arrears',
      receiverType: 'tenant',
      receiverId: tenant.id,
      receiverInfo: {
        name: tenant.contactPerson || tenant.companyName,
        phone: tenant.phone,
        email: tenant.email
      },
      title: `欠款催缴通知`,
      content: `您的账单${bill.billNo}已产生欠款${arrearsAmount}元，请尽快缴纳。`,
      relatedType: 'bill',
      relatedId: bill.id,
      notificationChannels: { sms: true, app: true, email: true },
      status: 'pending'
    });

    console.log(`[定时任务] 已为账单 ${bill.billNo} 生成催缴通知，租户: ${tenant.companyName}`);
    return true;
  } catch (error) {
    console.error('[定时任务] 发送催缴通知错误:', error);
    return false;
  }
};

const checkOverdueBills = async () => {
  console.log('[定时任务] 开始执行逾期账单检查任务:', new Date().toISOString());

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdueBills = await Bill.findAll({
      where: {
        status: { [Op.in]: ['unpaid', 'partial_paid'] },
        dueDate: { [Op.lt]: today }
      },
      include: [
        { model: Tenant, as: 'billTenant', attributes: ['id', 'companyName', 'contactPerson', 'phone', 'email'] },
        { model: LeaseContract, as: 'contract' }
      ]
    });

    console.log(`[定时任务] 发现 ${overdueBills.length} 个逾期账单`);

    if (overdueBills.length === 0) {
      console.log('[定时任务] 没有逾期账单需要处理');
      return;
    }

    let successCount = 0;
    let failCount = 0;

    for (const bill of overdueBills) {
      if (bill.status !== 'overdue') {
        await bill.update({ status: 'overdue' });
      }

      const success = await sendArrearsNotification(bill);
      if (success) {
        successCount++;
      } else {
        failCount++;
      }
    }

    console.log(`[定时任务] 逾期账单处理完成: 成功 ${successCount} 个, 失败 ${failCount} 个`);
  } catch (error) {
    console.error('[定时任务] 逾期账单检查任务执行错误:', error);
  }
};

const checkMonthlyParkingBills = async () => {
  console.log('[定时任务] 开始执行月租停车费自动生成任务:', new Date().toISOString());

  try {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const billPeriod = `${year}-${String(month + 1).padStart(2, '0')}`;

    const activeLeases = await require('../models').ParkingLease.findAll({
      where: {
        status: 'active',
        startDate: { [Op.lte]: today }
      },
      include: [
        { model: require('../models').ParkingSpace, as: 'parkingSpace' },
        { model: require('../models').Tenant, as: 'leaseTenant' }
      ]
    });

    console.log(`[定时任务] 发现 ${activeLeases.length} 个生效中的月租绑定`);

    let generatedCount = 0;

    for (const lease of activeLeases) {
      if (lease.endDate && new Date(lease.endDate) < today) {
        continue;
      }

      const existingBill = await require('../models').Bill.findOne({
        where: {
          tenantId: lease.tenantId,
          billType: 'parking_fee',
          billPeriod: billPeriod,
          description: { [Op.like]: `%${lease.leaseNo}%` }
        }
      });

      if (existingBill) {
        console.log(`[定时任务] 月租 ${lease.leaseNo} 本月账单已存在，跳过`);
        continue;
      }

      const parkingFee = lease.monthlyFee;
      if (!parkingFee || parkingFee <= 0) {
        continue;
      }

      const billCount = await require('../models').Bill.count({
        where: {
          createdAt: {
            [Op.between]: [new Date(year, month, 1), new Date(year, month + 1, 0)]
          }
        }
      });

      const billNo = `ZD${year}${String(month + 1).padStart(2, '0')}${String(billCount + 1).padStart(6, '0')}`;

      const billDate = new Date();
      const dueDate = new Date(year, month + 1, 5);

      await require('../models').Bill.create({
        billNo,
        contractId: null,
        tenantId: lease.tenantId,
        billType: 'parking_fee',
        billPeriod,
        billDate,
        dueDate,
        amount: parkingFee,
        paidAmount: 0,
        unpaidAmount: parkingFee,
        status: 'unpaid',
        description: `月租停车费 - ${lease.leaseNo} - 车位 ${lease.parkingSpace?.spaceNo || 'N/A'}`
      });

      generatedCount++;
      console.log(`[定时任务] 已为月租 ${lease.leaseNo} 生成账单 ${billNo}，金额: ${parkingFee} 元`);
    }

    console.log(`[定时任务] 月租停车费账单生成完成: 共生成 ${generatedCount} 个账单`);
  } catch (error) {
    console.error('[定时任务] 月租停车费自动生成任务执行错误:', error);
  }
};

const initScheduler = () => {
  console.log('[定时任务] 初始化定时任务调度器');

  const checkOverdueCron = process.env.CRON_OVERDUE_CHECK || '0 0 * * *';
  console.log(`[定时任务] 逾期账单检查任务调度时间: ${checkOverdueCron}`);
  cron.schedule(checkOverdueCron, checkOverdueBills);

  const parkingBillCron = process.env.CRON_PARKING_BILL || '0 1 1 * *';
  console.log(`[定时任务] 月租停车费生成任务调度时间: ${parkingBillCron}`);
  cron.schedule(parkingBillCron, checkMonthlyParkingBills);

  console.log('[定时任务] 定时任务调度器初始化完成');
};

module.exports = {
  initScheduler,
  checkOverdueBills,
  checkMonthlyParkingBills,
  sendArrearsNotification
};
