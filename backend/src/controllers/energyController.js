const { EnergyMeter, EnergyReading, EnergyRate, EnergyAlert, WorkOrder, Unit, Tenant, Bill, User, Sequelize } = require('../models');
const { Op } = require('sequelize');
const dayjs = require('dayjs');

const generateReadingNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  const count = await EnergyReading.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(year, date.getMonth(), 1), new Date(year, date.getMonth() + 1, 0)]
      }
    }
  });
  
  return `CB${year}${month}${String(count + 1).padStart(6, '0')}`;
};

const generateAlertNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  const count = await EnergyAlert.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(year, date.getMonth(), 1), new Date(year, date.getMonth() + 1, 0)]
      }
    }
  });
  
  return `AL${year}${month}${String(count + 1).padStart(6, '0')}`;
};

const calculateTieredUsage = (usage, tiers) => {
  if (!tiers || tiers.length === 0) return { totalAmount: 0, details: [] };
  
  const sortedTiers = [...tiers].sort((a, b) => a.start - b.start);
  let remainingUsage = usage;
  let totalAmount = 0;
  const details = [];
  
  for (let i = 0; i < sortedTiers.length; i++) {
    const tier = sortedTiers[i];
    const nextTier = sortedTiers[i + 1];
    
    let tierUsage = 0;
    if (nextTier) {
      tierUsage = Math.min(remainingUsage, nextTier.start - tier.start);
    } else {
      tierUsage = remainingUsage;
    }
    
    if (tierUsage <= 0) break;
    
    const tierAmount = tierUsage * tier.rate;
    totalAmount += tierAmount;
    remainingUsage -= tierUsage;
    
    details.push({
      tier: i + 1,
      start: tier.start,
      end: nextTier ? nextTier.start : null,
      usage: tierUsage,
      rate: tier.rate,
      amount: parseFloat(tierAmount.toFixed(4))
    });
    
    if (remainingUsage <= 0) break;
  }
  
  return {
    totalAmount: parseFloat(totalAmount.toFixed(2)),
    details
  };
};

const checkAbnormalUsage = async (meterId, currentUsage, currentPeriod) => {
  const meter = await EnergyMeter.findByPk(meterId);
  if (!meter) return null;
  
  const currentYear = parseInt(currentPeriod.split('-')[0]);
  const currentMonth = parseInt(currentPeriod.split('-')[1]);
  
  const lastMonthPeriod = currentMonth === 1 
    ? `${currentYear - 1}-12` 
    : `${currentYear}-${String(currentMonth - 1).padStart(2, '0')}`;
  
  const lastYearPeriod = `${currentYear - 1}-${String(currentMonth).padStart(2, '0')}`;
  
  const lastMonthReading = await EnergyReading.findOne({
    where: { meterId, billPeriod: lastMonthPeriod }
  });
  
  const lastYearReading = await EnergyReading.findOne({
    where: { meterId, billPeriod: lastYearPeriod }
  });
  
  const anomalies = [];
  const momRate = lastMonthReading && lastMonthReading.actualUsage > 0 
    ? (currentUsage - lastMonthReading.actualUsage) / lastMonthReading.actualUsage * 100 
    : 0;
  
  const yoyRate = lastYearReading && lastYearReading.actualUsage > 0 
    ? (currentUsage - lastYearReading.actualUsage) / lastYearReading.actualUsage * 100 
    : 0;
  
  if (momRate > 50 || momRate < -50) {
    anomalies.push({
      type: 'usage_spike',
      message: `用量环比变化${momRate > 0 ? '增长' : '下降'}${Math.abs(momRate).toFixed(1)}%`,
      previousPeriod: lastMonthPeriod,
      previousUsage: lastMonthReading?.actualUsage || 0,
      currentUsage,
      changeRate: momRate
    });
  }
  
  if (yoyRate > 50 || yoyRate < -50) {
    anomalies.push({
      type: 'usage_spike',
      message: `用量同比变化${yoyRate > 0 ? '增长' : '下降'}${Math.abs(yoyRate).toFixed(1)}%`,
      previousPeriod: lastYearPeriod,
      previousUsage: lastYearReading?.actualUsage || 0,
      currentUsage,
      changeRate: yoyRate
    });
  }
  
  if (currentUsage < 0) {
    anomalies.push({
      type: 'negative_usage',
      message: '用量为负数，请检查读数',
      currentUsage
    });
  }
  
  return anomalies.length > 0 ? anomalies : null;
};

const getEnergyMeters = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, unitId, tenantId, meterType, status, keyword } = req.query;
    
    const whereClause = {};
    
    if (unitId) {
      whereClause.unitId = unitId;
    }
    
    if (tenantId) {
      whereClause.tenantId = tenantId;
    }
    
    if (meterType) {
      whereClause.meterType = meterType;
    }
    
    if (status) {
      whereClause.status = status;
    }
    
    if (keyword) {
      whereClause[Op.or] = [
        { meterNo: { [Op.like]: `%${keyword}%` } },
        { location: { [Op.like]: `%${keyword}%` } }
      ];
    }

    const { count, rows } = await EnergyMeter.findAndCountAll({
      where: whereClause,
      include: [
        { model: Unit, as: 'meterUnit', include: [{ model: Building, as: 'unitBuilding' }, { model: Floor, as: 'floor' }] },
        { model: Tenant, as: 'meterTenant', attributes: ['id', 'companyName'] }
      ],
      order: [['meterType', 'ASC'], ['meterNo', 'ASC']],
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
    console.error('获取表具列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const createEnergyMeter = async (req, res) => {
  try {
    const { 
      meterNo, meterType, unitId, tenantId, location, 
      initialReading, currentReading, multiplier, installDate, 
      rateType, flatRate, tieredRateId, unit, status, description 
    } = req.body;

    if (!meterNo || !meterType || !unitId) {
      return res.status(400).json({ message: '表具编号、类型和关联单元不能为空' });
    }

    const existing = await EnergyMeter.findOne({ where: { meterNo } });
    if (existing) {
      return res.status(400).json({ message: '该表具编号已存在' });
    }

    const meter = await EnergyMeter.create({
      meterNo,
      meterType,
      unitId,
      tenantId,
      location,
      initialReading: initialReading || 0,
      currentReading: currentReading || initialReading || 0,
      multiplier: multiplier || 1,
      installDate,
      rateType: rateType || 'flat',
      flatRate: flatRate || 0,
      tieredRateId,
      unit: unit || (meterType === 'electricity' ? 'kWh' : 'm³'),
      status: status || 'active',
      description
    });

    const newMeter = await EnergyMeter.findByPk(meter.id, {
      include: [
        { model: Unit, as: 'meterUnit' },
        { model: Tenant, as: 'meterTenant' }
      ]
    });

    res.status(201).json({ message: '表具创建成功', data: newMeter });
  } catch (error) {
    console.error('创建表具错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getEnergyReadings = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, meterId, billPeriod, status, startDate, endDate } = req.query;
    
    const whereClause = {};
    
    if (meterId) {
      whereClause.meterId = meterId;
    }
    
    if (billPeriod) {
      whereClause.billPeriod = billPeriod;
    }
    
    if (status) {
      whereClause.status = status;
    }
    
    if (startDate && endDate) {
      whereClause.readingDate = {
        [Op.between]: [new Date(startDate), new Date(endDate + ' 23:59:59')]
      };
    }

    const { count, rows } = await EnergyReading.findAndCountAll({
      where: whereClause,
      include: [
        { model: EnergyMeter, as: 'meter', include: [{ model: Unit, as: 'meterUnit' }, { model: Tenant, as: 'meterTenant' }] },
        { model: User, as: 'operator', attributes: ['id', 'name'] }
      ],
      order: [['readingDate', 'DESC']],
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
    console.error('获取抄表记录错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const createEnergyReading = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { meterId, readingDate, readingType, currentReading, billPeriod } = req.body;

    if (!meterId || !readingDate || currentReading === undefined) {
      await transaction.rollback();
      return res.status(400).json({ message: '表具ID、抄表日期和当前读数不能为空' });
    }

    const meter = await EnergyMeter.findByPk(meterId, { transaction });
    if (!meter) {
      await transaction.rollback();
      return res.status(404).json({ message: '表具不存在' });
    }

    const previousReading = meter.currentReading;
    const usage = currentReading - previousReading;
    const actualUsage = usage * meter.multiplier;

    let totalAmount = 0;
    let tieredDetails = null;

    if (meter.rateType === 'flat' && meter.flatRate) {
      totalAmount = actualUsage * meter.flatRate;
    } else if (meter.rateType === 'tiered' && meter.tieredRateId) {
      const rate = await EnergyRate.findByPk(meter.tieredRateId, { transaction });
      if (rate && rate.tiers) {
        const tieredResult = calculateTieredUsage(actualUsage, rate.tiers);
        totalAmount = tieredResult.totalAmount;
        tieredDetails = tieredResult.details;
      }
    }

    const readingNo = await generateReadingNo();

    const reading = await EnergyReading.create({
      readingNo,
      meterId,
      readingDate,
      readingType: readingType || 'regular',
      previousReading,
      currentReading,
      usage,
      multiplier: meter.multiplier,
      actualUsage,
      unitPrice: meter.flatRate || 0,
      totalAmount: parseFloat(totalAmount.toFixed(2)),
      tieredDetails,
      billPeriod,
      isBilled: false,
      operatorId: req.user?.id,
      isAbnormal: false,
      status: 'pending'
    }, { transaction });

    const anomalies = await checkAbnormalUsage(meterId, actualUsage, billPeriod || dayjs(readingDate).format('YYYY-MM'));
    
    if (anomalies) {
      for (const anomaly of anomalies) {
        const alertNo = await generateAlertNo();
        await EnergyAlert.create({
          alertNo,
          meterId,
          readingId: reading.id,
          alertType: anomaly.type,
          alertLevel: anomaly.changeRate && Math.abs(anomaly.changeRate) > 100 ? 'high' : 'medium',
          previousPeriod: anomaly.previousPeriod,
          previousUsage: anomaly.previousUsage,
          currentPeriod: billPeriod || dayjs(readingDate).format('YYYY-MM'),
          currentUsage: actualUsage,
          changeRate: anomaly.changeRate,
          alertMessage: anomaly.message,
          status: 'pending',
          workOrderCreated: false
        }, { transaction });
      }
      
      await reading.update({ isAbnormal: true, abnormalReason: anomalies.map(a => a.message).join('; ') }, { transaction });
    }

    await meter.update({ currentReading }, { transaction });

    await transaction.commit();

    const newReading = await EnergyReading.findByPk(reading.id, {
      include: [
        { model: EnergyMeter, as: 'meter' },
        { model: User, as: 'operator' }
      ]
    });

    res.status(201).json({ 
      message: anomalies ? '抄表成功，存在异常用量' : '抄表成功', 
      data: newReading,
      hasAnomalies: !!anomalies,
      anomalies
    });
  } catch (error) {
    await transaction.rollback();
    console.error('创建抄表记录错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getEnergyAlerts = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, meterId, alertType, status, alertLevel } = req.query;
    
    const whereClause = {};
    
    if (meterId) {
      whereClause.meterId = meterId;
    }
    
    if (alertType) {
      whereClause.alertType = alertType;
    }
    
    if (status) {
      whereClause.status = status;
    }
    
    if (alertLevel) {
      whereClause.alertLevel = alertLevel;
    }

    const { count, rows } = await EnergyAlert.findAndCountAll({
      where: whereClause,
      include: [
        { model: EnergyMeter, as: 'meter', include: [{ model: Unit, as: 'meterUnit' }, { model: Tenant, as: 'meterTenant' }] },
        { model: EnergyReading, as: 'reading' },
        { model: WorkOrder, as: 'workOrder' },
        { model: User, as: 'resolver', attributes: ['id', 'name'] }
      ],
      order: [
        ['alertLevel', 'DESC'],
        ['createdAt', 'DESC']
      ],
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
    console.error('获取能耗告警错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const createWorkOrderFromAlert = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { alertId } = req.params;

    const alert = await EnergyAlert.findByPk(alertId, {
      include: [{ model: EnergyMeter, as: 'meter' }]
    }, { transaction });
    
    if (!alert) {
      await transaction.rollback();
      return res.status(404).json({ message: '告警不存在' });
    }

    if (alert.workOrderCreated) {
      await transaction.rollback();
      return res.status(400).json({ message: '该告警已创建排查工单' });
    }

    const { WorkOrder } = require('../models');
    const workOrder = await WorkOrder.create({
      orderNo: `GZ${dayjs().format('YYYYMMDD')}${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`,
      orderType: 'repair',
      unitId: alert.meter?.unitId,
      tenantId: alert.meter?.tenantId,
      title: `能耗异常排查 - ${alert.meter?.meterNo}`,
      description: `告警类型: ${alert.alertType}\n告警消息: ${alert.alertMessage}\n当前用量: ${alert.currentUsage}\n变化率: ${alert.changeRate ? alert.changeRate + '%' : '-'}\n请排查表具读数是否正常`,
      priority: alert.alertLevel === 'high' || alert.alertLevel === 'urgent' ? 'high' : 'medium',
      status: 'pending',
      reporterId: req.user?.id
    }, { transaction });

    await alert.update({
      workOrderId: workOrder.id,
      workOrderCreated: true,
      status: 'investigating'
    }, { transaction });

    await transaction.commit();

    res.json({ message: '排查工单创建成功', workOrderId: workOrder.id, workOrderNo: workOrder.orderNo });
  } catch (error) {
    await transaction.rollback();
    console.error('创建排查工单错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getEnergyStats = async (req, res) => {
  try {
    const { period = 'month', year = dayjs().year(), month = dayjs().month() + 1, unitId, tenantId } = req.query;
    
    const currentPeriod = `${year}-${String(month).padStart(2, '0')}`;
    const lastMonthPeriod = month === 1 
      ? `${year - 1}-12` 
      : `${year}-${String(month - 1).padStart(2, '0')}`;
    const lastYearPeriod = `${year - 1}-${String(month).padStart(2, '0')}`;

    const whereClause = {};
    if (unitId) whereClause.unitId = unitId;
    if (tenantId) whereClause.tenantId = tenantId;

    const meterIds = (await EnergyMeter.findAll({
      where: whereClause,
      attributes: ['id']
    })).map(m => m.id);

    const readingWhere = { meterId: { [Op.in]: meterIds } };

    const currentReadings = await EnergyReading.findAll({
      where: { ...readingWhere, billPeriod: currentPeriod },
      attributes: ['meterType', 'actualUsage', 'totalAmount', 'billPeriod']
    });

    const lastMonthReadings = await EnergyReading.findAll({
      where: { ...readingWhere, billPeriod: lastMonthPeriod },
      attributes: ['meterType', 'actualUsage', 'totalAmount', 'billPeriod']
    });

    const lastYearReadings = await EnergyReading.findAll({
      where: { ...readingWhere, billPeriod: lastYearPeriod },
      attributes: ['meterType', 'actualUsage', 'totalAmount', 'billPeriod']
    });

    const aggregateByType = (readings) => {
      const result = { electricity: 0, water: 0, gas: 0, totalUsage: 0, totalAmount: 0 };
      readings.forEach(r => {
        const type = r.meterType;
        if (result[type] !== undefined) {
          result[type] += parseFloat(r.actualUsage) || 0;
        }
        result.totalUsage += parseFloat(r.actualUsage) || 0;
        result.totalAmount += parseFloat(r.totalAmount) || 0;
      });
      return result;
    };

    const current = aggregateByType(currentReadings);
    const lastMonth = aggregateByType(lastMonthReadings);
    const lastYear = aggregateByType(lastYearReadings);

    const calculateRate = (current, previous) => {
      if (!previous || previous === 0) return 0;
      return parseFloat(((current - previous) / previous * 100).toFixed(2));
    };

    const pendingAlerts = await EnergyAlert.count({ where: { status: 'pending' } });
    const investigatingAlerts = await EnergyAlert.count({ where: { status: 'investigating' } });

    res.json({
      currentPeriod,
      current,
      lastMonth: {
        period: lastMonthPeriod,
        data: lastMonth,
        momRate: {
          electricity: calculateRate(current.electricity, lastMonth.electricity),
          water: calculateRate(current.water, lastMonth.water),
          gas: calculateRate(current.gas, lastMonth.gas),
          totalUsage: calculateRate(current.totalUsage, lastMonth.totalUsage),
          totalAmount: calculateRate(current.totalAmount, lastMonth.totalAmount)
        }
      },
      lastYear: {
        period: lastYearPeriod,
        data: lastYear,
        yoyRate: {
          electricity: calculateRate(current.electricity, lastYear.electricity),
          water: calculateRate(current.water, lastYear.water),
          gas: calculateRate(current.gas, lastYear.gas),
          totalUsage: calculateRate(current.totalUsage, lastYear.totalUsage),
          totalAmount: calculateRate(current.totalAmount, lastYear.totalAmount)
        }
      },
      alerts: {
        pending: pendingAlerts,
        investigating: investigatingAlerts
      }
    });
  } catch (error) {
    console.error('获取能耗统计错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const getEnergyRates = async (req, res) => {
  try {
    const { energyType, isActive } = req.query;
    
    const whereClause = {};
    
    if (energyType) {
      whereClause.energyType = energyType;
    }
    
    if (isActive !== undefined) {
      whereClause.isActive = isActive === 'true';
    }

    const rates = await EnergyRate.findAll({
      where: whereClause,
      order: [['effectiveDate', 'DESC']]
    });

    res.json({ data: rates });
  } catch (error) {
    console.error('获取费率错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

const createEnergyRate = async (req, res) => {
  try {
    const { rateName, energyType, rateType, tiers, timeSlots, effectiveDate, expireDate, isActive, description } = req.body;

    if (!rateName || !energyType || !rateType || !tiers) {
      return res.status(400).json({ message: '费率名称、类型、费率类型和阶梯配置不能为空' });
    }

    const rate = await EnergyRate.create({
      rateName,
      energyType,
      rateType,
      tiers,
      timeSlots,
      effectiveDate,
      expireDate,
      isActive: isActive !== undefined ? isActive : true,
      description
    });

    res.status(201).json({ message: '费率创建成功', data: rate });
  } catch (error) {
    console.error('创建费率错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

module.exports = {
  getEnergyMeters,
  createEnergyMeter,
  getEnergyReadings,
  createEnergyReading,
  getEnergyAlerts,
  createWorkOrderFromAlert,
  getEnergyStats,
  getEnergyRates,
  createEnergyRate,
  calculateTieredUsage,
  checkAbnormalUsage
};
