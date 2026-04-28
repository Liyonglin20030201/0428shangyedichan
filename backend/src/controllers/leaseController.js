const { Tenant, LeaseContract, Bill, Unit, Building, Floor, Payment } = require('../models');
const { Op } = require('sequelize');

// ==================== 租户管理 ====================

// 获取租户列表
const getTenants = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword, status } = req.query;
    
    const whereClause = {};
    
    if (keyword) {
      whereClause[Op.or] = [
        { companyName: { [Op.like]: `%${keyword}%` } },
        { contactPerson: { [Op.like]: `%${keyword}%` } },
        { phone: { [Op.like]: `%${keyword}%` } }
      ];
    }
    
    if (status !== undefined && status !== '') {
      whereClause.status = status;
    }

    const { count, rows } = await Tenant.findAndCountAll({
      where: whereClause,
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
    console.error('获取租户列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取所有租户（下拉框用）
const getAllTenants = async (req, res) => {
  try {
    const tenants = await Tenant.findAll({
      where: { status: 1 },
      order: [['companyName', 'ASC']]
    });

    res.json({ data: tenants });
  } catch (error) {
    console.error('获取所有租户错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取租户详情
const getTenantById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const tenant = await Tenant.findByPk(id, {
      include: [
        { 
          model: LeaseContract, 
          as: 'contracts',
          include: [
            { model: Unit, as: 'unit', include: [{ model: Building, as: 'unitBuilding' }, { model: Floor, as: 'floor' }] }
          ]
        }
      ]
    });

    if (!tenant) {
      return res.status(404).json({ message: '租户不存在' });
    }

    res.json(tenant);
  } catch (error) {
    console.error('获取租户详情错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 创建租户
const createTenant = async (req, res) => {
  try {
    const { companyName, contactPerson, phone, email, businessLicense, industry, address } = req.body;

    if (!companyName || !contactPerson) {
      return res.status(400).json({ message: '公司名称和联系人不能为空' });
    }

    const tenant = await Tenant.create({
      companyName,
      contactPerson,
      phone,
      email,
      businessLicense,
      industry,
      address,
      status: 1
    });

    res.status(201).json({ message: '租户创建成功', data: tenant });
  } catch (error) {
    console.error('创建租户错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 更新租户
const updateTenant = async (req, res) => {
  try {
    const { id } = req.params;
    const { companyName, contactPerson, phone, email, businessLicense, industry, address, status } = req.body;

    const tenant = await Tenant.findByPk(id);
    if (!tenant) {
      return res.status(404).json({ message: '租户不存在' });
    }

    await tenant.update({
      companyName,
      contactPerson,
      phone,
      email,
      businessLicense,
      industry,
      address,
      status
    });

    res.json({ message: '租户更新成功', data: tenant });
  } catch (error) {
    console.error('更新租户错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 删除租户
const deleteTenant = async (req, res) => {
  try {
    const { id } = req.params;

    const tenant = await Tenant.findByPk(id);
    if (!tenant) {
      return res.status(404).json({ message: '租户不存在' });
    }

    const contractCount = await LeaseContract.count({ 
      where: { tenantId: id, status: { [Op.in]: ['active', 'pending'] } } 
    });
    if (contractCount > 0) {
      return res.status(400).json({ message: '该租户存在未结束的合同，无法删除' });
    }

    await tenant.destroy();

    res.json({ message: '租户删除成功' });
  } catch (error) {
    console.error('删除租户错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// ==================== 合同管理 ====================

// 生成合同编号
const generateContractNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  const count = await LeaseContract.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(year, date.getMonth(), 1), new Date(year, date.getMonth() + 1, 0)]
      }
    }
  });
  
  return `HT${year}${month}${String(count + 1).padStart(4, '0')}`;
};

// 获取合同列表
const getContracts = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, tenantId, unitId, status } = req.query;
    
    const whereClause = {};
    
    if (tenantId) {
      whereClause.tenantId = tenantId;
    }
    
    if (unitId) {
      whereClause.unitId = unitId;
    }
    
    if (status) {
      whereClause.status = status;
    }

    const { count, rows } = await LeaseContract.findAndCountAll({
      where: whereClause,
      include: [
        { model: Tenant, as: 'tenant', attributes: ['id', 'companyName', 'contactPerson'] },
        { 
          model: Unit, 
          as: 'unit',
          include: [
            { model: Building, as: 'unitBuilding', attributes: ['id', 'name'] },
            { model: Floor, as: 'floor', attributes: ['id', 'floorNumber', 'floorName'] }
          ]
        }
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
    console.error('获取合同列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取合同详情
const getContractById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const contract = await LeaseContract.findByPk(id, {
      include: [
        { model: Tenant, as: 'tenant' },
        { 
          model: Unit, 
          as: 'unit',
          include: [
            { model: Building, as: 'unitBuilding' },
            { model: Floor, as: 'floor' }
          ]
        },
        { 
          model: Bill, 
          as: 'bills',
          order: [['billDate', 'DESC']]
        }
      ]
    });

    if (!contract) {
      return res.status(404).json({ message: '合同不存在' });
    }

    res.json(contract);
  } catch (error) {
    console.error('获取合同详情错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 创建合同
const createContract = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { tenantId, unitId, startDate, endDate, monthlyRent, deposit, paymentMethod, paymentDays, description } = req.body;

    if (!tenantId || !unitId || !startDate || !endDate || !monthlyRent) {
      return res.status(400).json({ message: '必填字段不能为空' });
    }

    if (new Date(startDate) >= new Date(endDate)) {
      return res.status(400).json({ message: '开始日期必须早于结束日期' });
    }

    // 检查单元是否已被占用
    const activeContract = await LeaseContract.findOne({
      where: {
        unitId,
        status: { [Op.in]: ['active', 'pending'] }
      },
      transaction
    });

    if (activeContract) {
      await transaction.rollback();
      return res.status(400).json({ message: '该单元已被占用' });
    }

    const contractNo = await generateContractNo();

    const contract = await LeaseContract.create({
      contractNo,
      tenantId,
      unitId,
      startDate,
      endDate,
      monthlyRent,
      deposit,
      paymentMethod: paymentMethod || 'monthly',
      paymentDays: paymentDays || 5,
      status: 'active',
      description
    }, { transaction });

    // 更新单元状态
    await Unit.update({ status: 'occupied' }, {
      where: { id: unitId },
      transaction
    });

    // 生成账单
    await generateBillsForContract(contract, transaction);

    await transaction.commit();

    const newContract = await LeaseContract.findByPk(contract.id, {
      include: [
        { model: Tenant, as: 'tenant' },
        { model: Unit, as: 'unit', include: [{ model: Building, as: 'unitBuilding' }] }
      ]
    });

    res.status(201).json({ message: '合同创建成功', data: newContract });
  } catch (error) {
    await transaction.rollback();
    console.error('创建合同错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 为合同生成账单
const generateBillsForContract = async (contract, transaction) => {
  const startDate = new Date(contract.startDate);
  const endDate = new Date(contract.endDate);
  
  const bills = [];
  let currentDate = new Date(startDate);
  let billMonth = 1;

  while (currentDate <= endDate) {
    const billYear = currentDate.getFullYear();
    const billMonthStr = String(currentDate.getMonth() + 1).padStart(2, '0');
    
    // 计算账单金额
    let billAmount = parseFloat(contract.monthlyRent);
    
    // 检查是否是第一个月或最后一个月（可能不是整月）
    const monthStart = new Date(billYear, currentDate.getMonth(), 1);
    const monthEnd = new Date(billYear, currentDate.getMonth() + 1, 0);
    
    const periodStart = currentDate > monthStart ? currentDate : monthStart;
    const periodEnd = endDate < monthEnd ? endDate : monthEnd;
    
    const daysInPeriod = Math.ceil((periodEnd - periodStart) / (1000 * 60 * 60 * 24)) + 1;
    const daysInMonth = monthEnd.getDate();
    
    if (daysInPeriod < daysInMonth) {
      billAmount = (billAmount / daysInMonth) * daysInPeriod;
    }

    const billNo = `ZD${billYear}${billMonthStr}${String(billMonth).padStart(4, '0')}`;
    
    bills.push({
      billNo,
      contractId: contract.id,
      tenantId: contract.tenantId,
      billType: 'rent',
      billPeriod: `${billYear}-${billMonthStr}`,
      billDate: new Date(),
      dueDate: new Date(billYear, currentDate.getMonth(), contract.paymentDays || 5),
      amount: billAmount.toFixed(2),
      paidAmount: 0,
      unpaidAmount: billAmount.toFixed(2),
      status: 'unpaid'
    });

    // 下个月
    currentDate.setMonth(currentDate.getMonth() + 1);
    currentDate.setDate(1);
    billMonth++;
  }

  if (bills.length > 0) {
    await Bill.bulkCreate(bills, { transaction });
  }

  return bills;
};

// 续约合同
const renewContract = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { id } = req.params;
    const { newEndDate, newMonthlyRent, description } = req.body;

    const oldContract = await LeaseContract.findByPk(id);
    if (!oldContract) {
      await transaction.rollback();
      return res.status(404).json({ message: '合同不存在' });
    }

    if (oldContract.status !== 'active' && oldContract.status !== 'expired') {
      await transaction.rollback();
      return res.status(400).json({ message: '合同状态不允许续约' });
    }

    if (!newEndDate) {
      await transaction.rollback();
      return res.status(400).json({ message: '新的结束日期不能为空' });
    }

    const oldEndDate = new Date(oldContract.endDate);
    if (new Date(newEndDate) <= oldEndDate) {
      await transaction.rollback();
      return res.status(400).json({ message: '新的结束日期必须晚于原合同结束日期' });
    }

    // 标记原合同为已续约
    await oldContract.update({ status: 'renewed' }, { transaction });

    // 创建新合同
    const contractNo = await generateContractNo();
    const newContract = await LeaseContract.create({
      contractNo,
      tenantId: oldContract.tenantId,
      unitId: oldContract.unitId,
      startDate: new Date(oldEndDate.getTime() + 24 * 60 * 60 * 1000),
      endDate: newEndDate,
      monthlyRent: newMonthlyRent || oldContract.monthlyRent,
      deposit: oldContract.deposit,
      paymentMethod: oldContract.paymentMethod,
      paymentDays: oldContract.paymentDays,
      status: 'active',
      description: description || `续约合同 - 原合同号: ${oldContract.contractNo}`
    }, { transaction });

    // 生成新合同的账单
    await generateBillsForContract(newContract, transaction);

    await transaction.commit();

    res.json({ message: '合同续约成功', data: newContract });
  } catch (error) {
    await transaction.rollback();
    console.error('续约合同错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 解约合同
const terminateContract = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { id } = req.params;
    const { terminateDate, reason } = req.body;

    const contract = await LeaseContract.findByPk(id);
    if (!contract) {
      await transaction.rollback();
      return res.status(404).json({ message: '合同不存在' });
    }

    if (contract.status !== 'active') {
      await transaction.rollback();
      return res.status(400).json({ message: '合同状态不允许解约' });
    }

    // 更新合同状态
    await contract.update({
      status: 'terminated',
      description: `${contract.description || ''}\n解约日期: ${terminateDate || new Date().toISOString().split('T')[0]}\n解约原因: ${reason || ''}`
    }, { transaction });

    // 更新单元状态
    await Unit.update({ status: 'vacant' }, {
      where: { id: contract.unitId },
      transaction
    });

    // 取消未支付的账单
    await Bill.update({ status: 'overdue' }, {
      where: { contractId: id, status: 'unpaid' },
      transaction
    });

    await transaction.commit();

    res.json({ message: '合同解约成功' });
  } catch (error) {
    await transaction.rollback();
    console.error('解约合同错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// ==================== 账单管理 ====================

// 获取账单列表
const getBills = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, tenantId, contractId, status, billPeriod } = req.query;
    
    const whereClause = {};
    
    if (tenantId) {
      whereClause.tenantId = tenantId;
    }
    
    if (contractId) {
      whereClause.contractId = contractId;
    }
    
    if (status) {
      whereClause.status = status;
    }
    
    if (billPeriod) {
      whereClause.billPeriod = billPeriod;
    }

    const { count, rows } = await Bill.findAndCountAll({
      where: whereClause,
      include: [
        { model: Tenant, as: 'billTenant', attributes: ['id', 'companyName'] },
        { model: LeaseContract, as: 'contract', attributes: ['id', 'contractNo'] }
      ],
      order: [['billDate', 'DESC']],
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
    console.error('获取账单列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取账单详情
const getBillById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const bill = await Bill.findByPk(id, {
      include: [
        { model: Tenant, as: 'billTenant' },
        { model: LeaseContract, as: 'contract', include: [{ model: Unit, as: 'unit' }] },
        { model: Payment, as: 'payments' }
      ]
    });

    if (!bill) {
      return res.status(404).json({ message: '账单不存在' });
    }

    res.json(bill);
  } catch (error) {
    console.error('获取账单详情错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 生成账单编号
const generateBillNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  const count = await Bill.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(year, date.getMonth(), 1), new Date(year, date.getMonth() + 1, 0)]
      }
    }
  });
  
  return `ZD${year}${month}${String(count + 1).padStart(6, '0')}`;
};

// 手动创建账单
const createBill = async (req, res) => {
  try {
    const { contractId, tenantId, billType, billPeriod, billDate, dueDate, amount, description } = req.body;

    if (!tenantId || !billType || !billDate || !dueDate || !amount) {
      return res.status(400).json({ message: '必填字段不能为空' });
    }

    if (parseFloat(amount) <= 0) {
      return res.status(400).json({ message: '账单金额必须大于0' });
    }

    // 检查租户是否存在
    if (tenantId) {
      const tenant = await Tenant.findByPk(tenantId);
      if (!tenant) {
        return res.status(400).json({ message: '租户不存在' });
      }
    }

    // 检查合同是否存在
    if (contractId) {
      const contract = await LeaseContract.findByPk(contractId);
      if (!contract) {
        return res.status(400).json({ message: '合同不存在' });
      }
    }

    const billNo = await generateBillNo();

    const bill = await Bill.create({
      billNo,
      contractId,
      tenantId,
      billType: billType || 'other',
      billPeriod,
      billDate,
      dueDate,
      amount,
      paidAmount: 0,
      unpaidAmount: amount,
      status: 'unpaid',
      description
    });

    const newBill = await Bill.findByPk(bill.id, {
      include: [
        { model: Tenant, as: 'billTenant' },
        { model: LeaseContract, as: 'contract' }
      ]
    });

    res.status(201).json({ message: '账单创建成功', data: newBill });
  } catch (error) {
    console.error('创建账单错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

module.exports = {
  getTenants,
  getAllTenants,
  getTenantById,
  createTenant,
  updateTenant,
  deleteTenant,
  getContracts,
  getContractById,
  createContract,
  renewContract,
  terminateContract,
  getBills,
  getBillById,
  createBill
};
