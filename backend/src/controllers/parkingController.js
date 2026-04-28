const { ParkingSpace, ParkingLease, ParkingTempRecord, Tenant, Building, Bill, User, Sequelize } = require('../models');
const { Op } = require('sequelize');
const dayjs = require('dayjs');

const generateLeaseNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  const count = await ParkingLease.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(year, date.getMonth(), 1), new Date(year, date.getMonth() + 1, 0)]
      }
    }
  });
  
  return `CZ${year}${month}${String(count + 1).padStart(6, '0')}`;
};

const generateTempRecordNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  
  const count = await ParkingTempRecord.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(date.getFullYear(), date.getMonth(), date.getDate()), new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)]
      }
    }
  });
  
  return `LT${year}${month}${day}${hours}${minutes}${String(count + 1).padStart(4, '0')}`;
};

const calculateParkingFee = (enterTime, exitTime, feePerHour, freeMinutes = 30, maxDailyFee = null) => {
  const enter = new Date(enterTime);
  const exit = new Date(exitTime);
  
  const totalMinutes = Math.ceil((exit - enter) / (1000 * 60));
  
  if (totalMinutes <= freeMinutes) {
    return {
      totalMinutes,
      chargeableMinutes: 0,
      freeMinutes,
      totalAmount: 0,
      actualAmount: 0
    };
  }
  
  const chargeableMinutes = totalMinutes - freeMinutes;
  const hours = Math.ceil(chargeableMinutes / 60);
  let totalAmount = hours * feePerHour;
  
  if (maxDailyFee && totalAmount > maxDailyFee) {
    totalAmount = maxDailyFee;
  }
  
  return {
    totalMinutes,
    chargeableMinutes,
    freeMinutes,
    totalAmount: parseFloat(totalAmount.toFixed(2)),
    actualAmount: parseFloat(totalAmount.toFixed(2))
  };
};

const generatePaymentQRCode = async (recordId, amount) => {
  const record = await ParkingTempRecord.findByPk(recordId);
  if (!record) return null;
  
  const qrData = {
    recordId: record.id,
    recordNo: record.recordNo,
    plateNumber: record.plateNumber,
    amount: amount,
    timestamp: Date.now(),
    expireTime: Date.now() + 15 * 60 * 1000
  };
  
  const qrCodeBase64 = Buffer.from(JSON.stringify(qrData)).toString('base64');
  
  return {
    qrCodeData: qrCodeBase64,
    qrCodeUrl: `payment://parking?data=${encodeURIComponent(qrCodeBase64)}`,
    expireTime: new Date(qrData.expireTime)
  };
};

const getParkingSpaces = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, buildingId, spaceType, status, keyword } = req.query;
    
    const whereClause = {};
    
    if (buildingId) {
      whereClause.buildingId = buildingId;
    }
    
    if (spaceType) {
      whereClause.spaceType = spaceType;
    }
    
    if (status) {
      whereClause.status = status;
    }
    
    if (keyword) {
      whereClause[Op.or] = [
        { spaceNo: { [Op.like]: `%${keyword}%` } },
        { location: { [Op.like]: `%${keyword}%` } }
      ];
    }

    const { count, rows } = await ParkingSpace.findAndCountAll({
      where: whereClause,
      include: [
        { model: Building, as: 'spaceBuilding', attributes: ['id', 'name'] }
      ],
      order: [['buildingId', 'ASC'], ['spaceNo', 'ASC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json({
      data: rows,
      total: count,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(count / parseInt(pageSize))
    });
  } catch (error) {
    console.error('获取车位列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getParkingSpaceById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const space = await ParkingSpace.findByPk(id, {
      include: [
        { model: Building, as: 'spaceBuilding' },
        { model: ParkingLease, as: 'parkingLeases', include: [{ model: Tenant, as: 'leaseTenant' }] }
      ]
    });

    if (!space) {
      return res.status(404).json({ message: '车位不存在' });
    }

    res.json(space);
  } catch (error) {
    console.error('获取车位详情错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const createParkingSpace = async (req, res) => {
  try {
    const { buildingId, spaceNo, spaceType, location, area, monthlyFee, tempFeePerHour, tempFreeMinutes, tempMaxDailyFee, description } = req.body;

    if (!buildingId || !spaceNo) {
      return res.status(400).json({ message: '楼盘和车位编号不能为空' });
    }

    const existing = await ParkingSpace.findOne({ where: { buildingId, spaceNo } });
    if (existing) {
      return res.status(400).json({ message: '该车位编号已存在' });
    }

    const space = await ParkingSpace.create({
      buildingId,
      spaceNo,
      spaceType: spaceType || 'indoor',
      location,
      area,
      monthlyFee: monthlyFee || 0,
      tempFeePerHour: tempFeePerHour || 0,
      tempFreeMinutes: tempFreeMinutes || 30,
      tempMaxDailyFee,
      status: 'vacant',
      description
    });

    const newSpace = await ParkingSpace.findByPk(space.id, {
      include: [{ model: Building, as: 'spaceBuilding' }]
    });

    res.status(201).json({ message: '车位创建成功', data: newSpace });
  } catch (error) {
    console.error('创建车位错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const updateParkingSpace = async (req, res) => {
  try {
    const { id } = req.params;
    const { spaceType, location, area, monthlyFee, tempFeePerHour, tempFreeMinutes, tempMaxDailyFee, status, description } = req.body;

    const space = await ParkingSpace.findByPk(id);
    if (!space) {
      return res.status(404).json({ message: '车位不存在' });
    }

    await space.update({
      spaceType,
      location,
      area,
      monthlyFee,
      tempFeePerHour,
      tempFreeMinutes,
      tempMaxDailyFee,
      status,
      description
    });

    const updatedSpace = await ParkingSpace.findByPk(id, {
      include: [{ model: Building, as: 'spaceBuilding' }]
    });

    res.json({ message: '车位更新成功', data: updatedSpace });
  } catch (error) {
    console.error('更新车位错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const deleteParkingSpace = async (req, res) => {
  try {
    const { id } = req.params;

    const space = await ParkingSpace.findByPk(id);
    if (!space) {
      return res.status(404).json({ message: '车位不存在' });
    }

    const activeLease = await ParkingLease.findOne({
      where: { parkingSpaceId: id, status: 'active' }
    });
    
    if (activeLease) {
      return res.status(400).json({ message: '该车位有生效中的月租绑定，无法删除' });
    }

    await space.destroy();

    res.json({ message: '车位删除成功' });
  } catch (error) {
    console.error('删除车位错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getParkingLeases = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, tenantId, parkingSpaceId, status, keyword } = req.query;
    
    const whereClause = {};
    
    if (tenantId) {
      whereClause.tenantId = tenantId;
    }
    
    if (parkingSpaceId) {
      whereClause.parkingSpaceId = parkingSpaceId;
    }
    
    if (status) {
      whereClause.status = status;
    }
    
    if (keyword) {
      whereClause[Op.or] = [
        { leaseNo: { [Op.like]: `%${keyword}%` } },
        { plateNumber: { [Op.like]: `%${keyword}%` } }
      ];
    }

    const { count, rows } = await ParkingLease.findAndCountAll({
      where: whereClause,
      include: [
        { model: ParkingSpace, as: 'parkingSpace', include: [{ model: Building, as: 'spaceBuilding' }] },
        { model: Tenant, as: 'leaseTenant', attributes: ['id', 'companyName', 'contactPerson', 'phone'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json({
      data: rows,
      total: count,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(count / parseInt(pageSize))
    });
  } catch (error) {
    console.error('获取月租绑定列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const createParkingLease = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { parkingSpaceId, tenantId, plateNumber, plateNumbers, startDate, endDate, monthlyFee, paymentMethod, description } = req.body;

    if (!parkingSpaceId || !tenantId || !plateNumber || !startDate || !endDate) {
      await transaction.rollback();
      return res.status(400).json({ message: '必填字段不能为空' });
    }

    if (new Date(startDate) >= new Date(endDate)) {
      await transaction.rollback();
      return res.status(400).json({ message: '开始日期必须早于结束日期' });
    }

    const space = await ParkingSpace.findByPk(parkingSpaceId);
    if (!space) {
      await transaction.rollback();
      return res.status(404).json({ message: '车位不存在' });
    }

    if (space.status !== 'vacant') {
      await transaction.rollback();
      return res.status(400).json({ message: '该车位当前不可用' });
    }

    const activeLease = await ParkingLease.findOne({
      where: { parkingSpaceId, status: 'active' },
      transaction
    });
    
    if (activeLease) {
      await transaction.rollback();
      return res.status(400).json({ message: '该车位已有生效中的月租绑定' });
    }

    const leaseNo = await generateLeaseNo();

    const lease = await ParkingLease.create({
      leaseNo,
      parkingSpaceId,
      tenantId,
      plateNumber,
      plateNumbers: plateNumbers || [plateNumber],
      startDate,
      endDate,
      monthlyFee: monthlyFee || space.monthlyFee,
      paymentMethod: paymentMethod || 'monthly',
      status: 'active',
      description
    }, { transaction });

    await space.update({ status: 'occupied_monthly' }, { transaction });

    const parkingFee = monthlyFee || space.monthlyFee;
    if (parkingFee && parkingFee > 0) {
      const today = new Date();
      const year = today.getFullYear();
      const month = today.getMonth();
      const billPeriod = `${year}-${String(month + 1).padStart(2, '0')}`;

      const existingBill = await Bill.findOne({
        where: {
          tenantId,
          billType: 'parking_fee',
          billPeriod,
          description: { [Op.like]: `%${leaseNo}%` }
        },
        transaction
      });

      if (!existingBill) {
        const billCount = await Bill.count({
          where: {
            createdAt: {
              [Op.between]: [new Date(year, month, 1), new Date(year, month + 1, 0)]
            }
          },
          transaction
        });

        const billNo = `ZD${year}${String(month + 1).padStart(2, '0')}${String(billCount + 1).padStart(6, '0')}`;

        const billDate = new Date();
        const dueDate = new Date(year, month + 1, 5);

        await Bill.create({
          billNo,
          contractId: null,
          tenantId,
          billType: 'parking_fee',
          billPeriod,
          billDate,
          dueDate,
          amount: parkingFee,
          paidAmount: 0,
          unpaidAmount: parkingFee,
          status: 'unpaid',
          description: `月租停车费 - ${leaseNo} - 车位 ${space.spaceNo || 'N/A'}`
        }, { transaction });

        console.log(`[停车月租] 已为月租 ${leaseNo} 生成账单 ${billNo}，金额: ${parkingFee} 元`);
      }
    }

    await transaction.commit();

    const newLease = await ParkingLease.findByPk(lease.id, {
      include: [
        { model: ParkingSpace, as: 'parkingSpace', include: [{ model: Building, as: 'spaceBuilding' }] },
        { model: Tenant, as: 'leaseTenant' }
      ]
    });

    res.status(201).json({ message: '月租绑定成功', data: newLease });
  } catch (error) {
    await transaction.rollback();
    console.error('创建月租绑定错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const terminateParkingLease = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const lease = await ParkingLease.findByPk(id, { transaction });
    if (!lease) {
      await transaction.rollback();
      return res.status(404).json({ message: '月租绑定不存在' });
    }

    if (lease.status !== 'active') {
      await transaction.rollback();
      return res.status(400).json({ message: '该月租绑定状态不允许解约' });
    }

    await lease.update({ status: 'terminated' }, { transaction });

    const space = await ParkingSpace.findByPk(lease.parkingSpaceId, { transaction });
    if (space) {
      await space.update({ status: 'vacant' }, { transaction });
    }

    await transaction.commit();

    res.json({ message: '月租解约成功' });
  } catch (error) {
    await transaction.rollback();
    console.error('解约月租错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getTempRecords = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, plateNumber, status, startDate, endDate } = req.query;
    
    const whereClause = {};
    
    if (plateNumber) {
      whereClause.plateNumber = { [Op.like]: `%${plateNumber}%` };
    }
    
    if (status) {
      whereClause.status = status;
    }
    
    if (startDate && endDate) {
      whereClause.enterTime = {
        [Op.between]: [new Date(startDate), new Date(endDate + ' 23:59:59')]
      };
    }

    const { count, rows } = await ParkingTempRecord.findAndCountAll({
      where: whereClause,
      include: [
        { model: ParkingSpace, as: 'parkingSpace', include: [{ model: Building, as: 'spaceBuilding' }] }
      ],
      order: [['enterTime', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json({
      data: rows,
      total: count,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      totalPages: Math.ceil(count / parseInt(pageSize))
    });
  } catch (error) {
    console.error('获取临停记录错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const createTempEntry = async (req, res) => {
  try {
    const { parkingSpaceId, plateNumber, enterTime } = req.body;

    if (!plateNumber) {
      return res.status(400).json({ message: '车牌号不能为空' });
    }

    if (parkingSpaceId) {
      const space = await ParkingSpace.findByPk(parkingSpaceId);
      if (!space) {
        return res.status(404).json({ message: '车位不存在' });
      }
      if (space.status !== 'vacant' && space.status !== 'occupied_temp') {
        return res.status(400).json({ message: '该车位当前不可用' });
      }
      
      await space.update({ status: 'occupied_temp' });
    }

    const recordNo = await generateTempRecordNo();

    const record = await ParkingTempRecord.create({
      recordNo,
      parkingSpaceId,
      plateNumber: plateNumber.toUpperCase(),
      enterTime: enterTime || new Date(),
      freeMinutes: 30,
      feePerHour: parkingSpaceId ? (await ParkingSpace.findByPk(parkingSpaceId))?.tempFeePerHour || 10 : 10,
      status: 'parking'
    });

    const newRecord = await ParkingTempRecord.findByPk(record.id, {
      include: [{ model: ParkingSpace, as: 'parkingSpace', include: [{ model: Building, as: 'spaceBuilding' }] }]
    });

    res.status(201).json({ message: '入场登记成功', data: newRecord });
  } catch (error) {
    console.error('创建临停记录错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const processTempExit = async (req, res) => {
  try {
    const { id } = req.params;
    const { exitTime } = req.body;

    const record = await ParkingTempRecord.findByPk(id, {
      include: [{ model: ParkingSpace, as: 'parkingSpace' }]
    });
    
    if (!record) {
      return res.status(404).json({ message: '临停记录不存在' });
    }

    if (record.status !== 'parking') {
      return res.status(400).json({ message: '该车辆不在停车中' });
    }

    const actualExitTime = exitTime || new Date();
    const feePerHour = record.feePerHour || 10;
    const freeMinutes = record.freeMinutes || 30;
    const maxDailyFee = record.parkingSpace?.tempMaxDailyFee || null;

    const feeResult = calculateParkingFee(
      record.enterTime,
      actualExitTime,
      feePerHour,
      freeMinutes,
      maxDailyFee
    );

    await record.update({
      exitTime: actualExitTime,
      ...feeResult,
      status: 'pending_payment'
    });

    const qrData = await generatePaymentQRCode(record.id, feeResult.actualAmount);
    if (qrData) {
      await record.update({
        qrCodeData: qrData.qrCodeData,
        qrCodeExpireTime: qrData.expireTime
      });
    }

    const updatedRecord = await ParkingTempRecord.findByPk(record.id, {
      include: [{ model: ParkingSpace, as: 'parkingSpace', include: [{ model: Building, as: 'spaceBuilding' }] }]
    });

    res.json({ 
      message: '出场处理成功', 
      data: updatedRecord,
      qrData: qrData
    });
  } catch (error) {
    console.error('处理临停出场错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const confirmTempPayment = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { id } = req.params;
    const { paymentMethod, paidAmount } = req.body;

    const record = await ParkingTempRecord.findByPk(id, {
      include: [{ model: ParkingSpace, as: 'parkingSpace' }]
    }, { transaction });
    
    if (!record) {
      await transaction.rollback();
      return res.status(404).json({ message: '临停记录不存在' });
    }

    if (record.status !== 'pending_payment') {
      await transaction.rollback();
      return res.status(400).json({ message: '该记录当前不可缴费' });
    }

    const actualPaid = paidAmount || record.actualAmount;

    await record.update({
      paidAmount: actualPaid,
      paymentMethod: paymentMethod || 'qr_code',
      paymentTime: new Date(),
      status: 'paid'
    }, { transaction });

    if (record.parkingSpaceId) {
      const space = await ParkingSpace.findByPk(record.parkingSpaceId, { transaction });
      if (space) {
        await space.update({ status: 'vacant' }, { transaction });
      }
    }

    await transaction.commit();

    res.json({ message: '缴费确认成功' });
  } catch (error) {
    await transaction.rollback();
    console.error('确认临停缴费错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getParkingStats = async (req, res) => {
  try {
    const totalSpaces = await ParkingSpace.count();
    const vacantSpaces = await ParkingSpace.count({ where: { status: 'vacant' } });
    const monthlySpaces = await ParkingSpace.count({ where: { status: 'occupied_monthly' } });
    const tempSpaces = await ParkingSpace.count({ where: { status: 'occupied_temp' } });
    
    const activeLeases = await ParkingLease.count({ where: { status: 'active' } });
    const parkingNow = await ParkingTempRecord.count({ where: { status: 'parking' } });
    const pendingPayment = await ParkingTempRecord.count({ where: { status: 'pending_payment' } });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayTempRecords = await ParkingTempRecord.findAll({
      where: {
        enterTime: {
          [Op.between]: [today, tomorrow]
        }
      }
    });

    let todayIncome = 0;
    todayTempRecords.forEach(r => {
      if (r.paidAmount) todayIncome += parseFloat(r.paidAmount);
    });

    res.json({
      totalSpaces,
      vacantSpaces,
      monthlySpaces,
      tempSpaces,
      occupancyRate: totalSpaces > 0 ? parseFloat(((totalSpaces - vacantSpaces) / totalSpaces * 100).toFixed(2)) : 0,
      activeLeases,
      parkingNow,
      pendingPayment,
      todayIncome,
      statusDistribution: {
        vacant: vacantSpaces,
        monthly: monthlySpaces,
        temp: tempSpaces
      }
    });
  } catch (error) {
    console.error('获取停车统计错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

module.exports = {
  getParkingSpaces,
  getParkingSpaceById,
  createParkingSpace,
  updateParkingSpace,
  deleteParkingSpace,
  getParkingLeases,
  createParkingLease,
  terminateParkingLease,
  getTempRecords,
  createTempEntry,
  processTempExit,
  confirmTempPayment,
  getParkingStats,
  calculateParkingFee,
  generatePaymentQRCode
};
