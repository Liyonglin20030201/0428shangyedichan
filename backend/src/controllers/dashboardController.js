const { Building, Floor, Unit, LeaseContract, Bill, Payment, Tenant, WorkOrder } = require('../models');
const { Op, Sequelize } = require('sequelize');

// 获取仪表盘统计数据
const getDashboardStats = async (req, res) => {
  try {
    // 资产统计
    const totalBuildings = await Building.count({ where: { status: 1 } });
    const totalFloors = await Floor.count({ where: { status: 1 } });
    const totalUnits = await Unit.count();
    const occupiedUnits = await Unit.count({ where: { status: 'occupied' } });
    const vacantUnits = await Unit.count({ where: { status: 'vacant' } });

    // 空置率计算
    const vacancyRate = totalUnits > 0 ? ((vacantUnits / totalUnits) * 100).toFixed(2) : 0;

    // 租户统计
    const totalTenants = await Tenant.count({ where: { status: 1 } });
    const activeContracts = await LeaseContract.count({ where: { status: 'active' } });

    // 租金收入统计
    const currentMonth = new Date();
    const currentYear = currentMonth.getFullYear();
    const currentMonthNum = currentMonth.getMonth() + 1;

    // 本月账单总额
    const currentMonthBills = await Bill.sum('amount', {
      where: {
        billPeriod: `${currentYear}-${String(currentMonthNum).padStart(2, '0')}`
      }
    });

    // 本月实收金额
    const currentMonthPayments = await Payment.sum('amount', {
      where: {
        status: 1,
        paymentDate: {
          [Op.between]: [
            new Date(currentYear, currentMonthNum - 1, 1),
            new Date(currentYear, currentMonthNum, 0)
          ]
        }
      }
    });

    // 欠款总额
    const totalArrears = await Bill.sum('unpaidAmount', {
      where: {
        status: { [Op.in]: ['unpaid', 'partial_paid', 'overdue'] }
      }
    });

    // 工单统计
    const pendingWorkOrders = await WorkOrder.count({
      where: { status: { [Op.in]: ['pending', 'assigned'] } }
    });
    const processingWorkOrders = await WorkOrder.count({
      where: { status: 'processing' }
    });

    res.json({
      assets: {
        totalBuildings,
        totalFloors,
        totalUnits,
        occupiedUnits,
        vacantUnits,
        vacancyRate: parseFloat(vacancyRate)
      },
      tenants: {
        totalTenants,
        activeContracts
      },
      finance: {
        currentMonthBills: currentMonthBills || 0,
        currentMonthPayments: currentMonthPayments || 0,
        totalArrears: totalArrears || 0
      },
      workOrders: {
        pending: pendingWorkOrders,
        processing: processingWorkOrders
      }
    });
  } catch (error) {
    console.error('获取仪表盘统计错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取租金收入趋势
const getRentTrend = async (req, res) => {
  try {
    const { months = 12 } = req.query;
    
    const results = [];
    const currentDate = new Date();
    
    for (let i = parseInt(months) - 1; i >= 0; i--) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const period = `${year}-${String(month).padStart(2, '0')}`;
      
      // 账单金额
      const billAmount = await Bill.sum('amount', {
        where: { billPeriod: period }
      });
      
      // 实收金额
      const paymentAmount = await Payment.sum('amount', {
        where: {
          status: 1,
          paymentDate: {
            [Op.between]: [
              new Date(year, month - 1, 1),
              new Date(year, month, 0)
            ]
          }
        }
      });
      
      results.push({
        month: `${year}年${month}月`,
        period,
        billAmount: billAmount || 0,
        paymentAmount: paymentAmount || 0
      });
    }
    
    res.json({ data: results });
  } catch (error) {
    console.error('获取租金趋势错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取楼盘出租情况
const getBuildingOccupancy = async (req, res) => {
  try {
    const buildings = await Building.findAll({
      where: { status: 1 },
      include: [
        {
          model: Unit,
          as: 'buildingUnits',
          attributes: []
        }
      ],
      attributes: [
        'id',
        'name',
        'totalFloors',
        [Sequelize.fn('COUNT', Sequelize.col('buildingUnits.id')), 'totalUnits']
      ],
      group: ['Building.id']
    });

    const results = [];
    for (const building of buildings) {
      const occupiedUnits = await Unit.count({
        where: {
          buildingId: building.id,
          status: 'occupied'
        }
      });
      
      const totalUnits = building.getDataValue('totalUnits') || 0;
      const occupancyRate = totalUnits > 0 ? ((occupiedUnits / totalUnits) * 100).toFixed(2) : 0;
      
      results.push({
        id: building.id,
        name: building.name,
        totalFloors: building.totalFloors,
        totalUnits,
        occupiedUnits,
        vacantUnits: totalUnits - occupiedUnits,
        occupancyRate: parseFloat(occupancyRate)
      });
    }
    
    res.json({ data: results });
  } catch (error) {
    console.error('获取楼盘出租情况错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取单元状态分布
const getUnitStatusDistribution = async (req, res) => {
  try {
    const statusCounts = await Unit.findAll({
      attributes: [
        'status',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      group: ['status']
    });

    const statusMap = {
      'vacant': { name: '空置', color: '#52c41a' },
      'occupied': { name: '已出租', color: '#1890ff' },
      'reserved': { name: '预留', color: '#faad14' },
      'maintenance': { name: '维护中', color: '#ff4d4f' }
    };

    const results = statusCounts.map(item => ({
      status: item.status,
      name: statusMap[item.status]?.name || item.status,
      color: statusMap[item.status]?.color || '#999',
      count: item.getDataValue('count')
    }));
    
    res.json({ data: results });
  } catch (error) {
    console.error('获取单元状态分布错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取最近活动
const getRecentActivities = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    // 最近合同
    const recentContracts = await LeaseContract.findAll({
      include: [
        { model: Tenant, as: 'tenant', attributes: ['id', 'companyName'] },
        { model: Unit, as: 'unit', attributes: ['id', 'unitNumber'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit)
    });
    
    // 最近收款
    const recentPayments = await Payment.findAll({
      include: [
        { model: Tenant, as: 'paymentTenant', attributes: ['id', 'companyName'] }
      ],
      where: { status: 1 },
      order: [['paymentDate', 'DESC']],
      limit: parseInt(limit)
    });
    
    // 最近工单
    const recentWorkOrders = await WorkOrder.findAll({
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name'] }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit)
    });
    
    res.json({
      recentContracts,
      recentPayments,
      recentWorkOrders
    });
  } catch (error) {
    console.error('获取最近活动错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取到期提醒
const getExpiryAlerts = async (req, res) => {
  try {
    const today = new Date();
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
    
    // 即将到期的合同 (30天内)
    const expiringContracts = await LeaseContract.findAll({
      where: {
        status: 'active',
        endDate: {
          [Op.between]: [today, nextMonth]
        }
      },
      include: [
        { model: Tenant, as: 'tenant', attributes: ['id', 'companyName'] },
        { model: Unit, as: 'unit', attributes: ['id', 'unitNumber'] }
      ],
      order: [['endDate', 'ASC']]
    });
    
    // 逾期账单
    const overdueBills = await Bill.findAll({
      where: {
        status: { [Op.in]: ['unpaid', 'partial_paid', 'overdue'] },
        dueDate: { [Op.lt]: today }
      },
      include: [
        { model: Tenant, as: 'billTenant', attributes: ['id', 'companyName'] }
      ],
      order: [['dueDate', 'ASC']]
    });
    
    res.json({
      expiringContracts,
      overdueBills
    });
  } catch (error) {
    console.error('获取到期提醒错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getRentTrend,
  getBuildingOccupancy,
  getUnitStatusDistribution,
  getRecentActivities,
  getExpiryAlerts
};
