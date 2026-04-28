const { Payment, Bill, Invoice, Tenant, LeaseContract, Unit } = require('../models');
const { Op, Sequelize } = require('sequelize');

// 生成付款编号
const generatePaymentNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  const count = await Payment.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(date.getFullYear(), date.getMonth(), date.getDate()), new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)]
      }
    }
  });
  
  return `SK${year}${month}${day}${String(count + 1).padStart(4, '0')}`;
};

// 生成发票编号
const generateInvoiceNo = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  const count = await Invoice.count({
    where: {
      createdAt: {
        [Op.between]: [new Date(year, date.getMonth(), 1), new Date(year, date.getMonth() + 1, 0)]
      }
    }
  });
  
  return `FP${year}${month}${String(count + 1).padStart(6, '0')}`;
};

// ==================== 收款管理 ====================

// 获取收款记录列表
const getPayments = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, tenantId, billId, startDate, endDate } = req.query;
    
    const whereClause = { status: 1 };
    
    if (tenantId) {
      whereClause.tenantId = tenantId;
    }
    
    if (billId) {
      whereClause.billId = billId;
    }
    
    if (startDate && endDate) {
      whereClause.paymentDate = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    } else if (startDate) {
      whereClause.paymentDate = { [Op.gte]: new Date(startDate) };
    } else if (endDate) {
      whereClause.paymentDate = { [Op.lte]: new Date(endDate) };
    }

    const { count, rows } = await Payment.findAndCountAll({
      where: whereClause,
      include: [
        { model: Tenant, as: 'paymentTenant', attributes: ['id', 'companyName'] },
        { model: Bill, as: 'bill', attributes: ['id', 'billNo', 'billPeriod'] },
        { model: Invoice, as: 'invoices' }
      ],
      order: [['paymentDate', 'DESC']],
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
    console.error('获取收款记录错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取收款详情
const getPaymentById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const payment = await Payment.findByPk(id, {
      include: [
        { model: Tenant, as: 'paymentTenant' },
        { model: Bill, as: 'bill', include: [{ model: LeaseContract, as: 'contract' }] },
        { model: Invoice, as: 'invoices' }
      ]
    });

    if (!payment) {
      return res.status(404).json({ message: '收款记录不存在' });
    }

    res.json(payment);
  } catch (error) {
    console.error('获取收款详情错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 新增收款
const createPayment = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { billId, amount, paymentDate, paymentMethod, transactionNo, remark } = req.body;

    if (!billId || !amount || !paymentDate) {
      await transaction.rollback();
      return res.status(400).json({ message: '账单ID、金额和付款日期不能为空' });
    }

    if (parseFloat(amount) <= 0) {
      await transaction.rollback();
      return res.status(400).json({ message: '收款金额必须大于0' });
    }

    const bill = await Bill.findByPk(billId, { transaction });
    if (!bill) {
      await transaction.rollback();
      return res.status(404).json({ message: '账单不存在' });
    }

    if (bill.status === 'paid') {
      await transaction.rollback();
      return res.status(400).json({ message: '该账单已全额支付' });
    }

    const paymentNo = await generatePaymentNo();

    const payment = await Payment.create({
      paymentNo,
      billId,
      contractId: bill.contractId,
      tenantId: bill.tenantId,
      paymentDate,
      amount,
      paymentMethod: paymentMethod || 'bank_transfer',
      transactionNo,
      operatorId: req.user.id,
      status: 1,
      remark
    }, { transaction });

    // 更新账单付款状态
    const newPaidAmount = parseFloat(bill.paidAmount) + parseFloat(amount);
    const newUnpaidAmount = parseFloat(bill.amount) - newPaidAmount;
    
    let newStatus = bill.status;
    if (newUnpaidAmount <= 0) {
      newStatus = 'paid';
    } else if (newPaidAmount > 0) {
      newStatus = 'partial_paid';
    }

    await bill.update({
      paidAmount: newPaidAmount,
      unpaidAmount: Math.max(0, newUnpaidAmount),
      status: newStatus
    }, { transaction });

    await transaction.commit();

    const newPayment = await Payment.findByPk(payment.id, {
      include: [
        { model: Tenant, as: 'paymentTenant' },
        { model: Bill, as: 'bill' }
      ]
    });

    res.status(201).json({ message: '收款记录创建成功', data: newPayment });
  } catch (error) {
    await transaction.rollback();
    console.error('创建收款记录错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 撤销收款
const cancelPayment = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { id } = req.params;

    const payment = await Payment.findByPk(id, { transaction });
    if (!payment) {
      await transaction.rollback();
      return res.status(404).json({ message: '收款记录不存在' });
    }

    if (payment.status === 0) {
      await transaction.rollback();
      return res.status(400).json({ message: '该收款记录已撤销' });
    }

    // 检查是否已开发票
    const invoiceCount = await Invoice.count({
      where: { paymentId: id, status: 1 },
      transaction
    });
    if (invoiceCount > 0) {
      await transaction.rollback();
      return res.status(400).json({ message: '该收款记录已开发票，无法撤销' });
    }

    // 更新收款状态
    await payment.update({ status: 0 }, { transaction });

    // 更新账单付款状态
    const bill = await Bill.findByPk(payment.billId, { transaction });
    if (bill) {
      const newPaidAmount = Math.max(0, parseFloat(bill.paidAmount) - parseFloat(payment.amount));
      const newUnpaidAmount = parseFloat(bill.amount) - newPaidAmount;
      
      let newStatus = bill.status;
      if (newPaidAmount <= 0) {
        newStatus = 'unpaid';
      } else if (newUnpaidAmount > 0) {
        newStatus = 'partial_paid';
      }

      await bill.update({
        paidAmount: newPaidAmount,
        unpaidAmount: newUnpaidAmount,
        status: newStatus
      }, { transaction });
    }

    await transaction.commit();

    res.json({ message: '收款记录撤销成功' });
  } catch (error) {
    await transaction.rollback();
    console.error('撤销收款记录错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// ==================== 发票管理 ====================

// 获取发票列表
const getInvoices = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, tenantId, paymentId, startDate, endDate } = req.query;
    
    const whereClause = { status: 1 };
    
    if (tenantId) {
      whereClause.tenantId = tenantId;
    }
    
    if (paymentId) {
      whereClause.paymentId = paymentId;
    }
    
    if (startDate && endDate) {
      whereClause.invoiceDate = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }

    const { count, rows } = await Invoice.findAndCountAll({
      where: whereClause,
      include: [
        { model: Tenant, as: 'invoiceTenant', attributes: ['id', 'companyName'] },
        { model: Payment, as: 'payment', attributes: ['id', 'paymentNo', 'amount'] }
      ],
      order: [['invoiceDate', 'DESC']],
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
    console.error('获取发票列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 开具发票
const createInvoice = async (req, res) => {
  const transaction = await require('../config/database').transaction();
  
  try {
    const { 
      paymentId, 
      billId, 
      invoiceType, 
      invoiceAmount, 
      taxAmount, 
      invoiceDate,
      invoiceTitle,
      taxNo,
      addressPhone,
      bankAccount,
      items,
      remark
    } = req.body;

    if (!invoiceAmount || !invoiceDate || !invoiceTitle) {
      await transaction.rollback();
      return res.status(400).json({ message: '发票金额、开票日期和发票抬头不能为空' });
    }

    let tenantId = null;
    if (paymentId) {
      const payment = await Payment.findByPk(paymentId, { transaction });
      if (!payment) {
        await transaction.rollback();
        return res.status(404).json({ message: '收款记录不存在' });
      }
      tenantId = payment.tenantId;
    } else if (billId) {
      const bill = await Bill.findByPk(billId, { transaction });
      if (!bill) {
        await transaction.rollback();
        return res.status(404).json({ message: '账单不存在' });
      }
      tenantId = bill.tenantId;
    }

    const invoiceNo = await generateInvoiceNo();

    const invoice = await Invoice.create({
      invoiceNo,
      paymentId,
      billId,
      tenantId,
      invoiceType: invoiceType || 'normal',
      invoiceAmount,
      taxAmount: taxAmount || 0,
      invoiceDate,
      invoiceTitle,
      taxNo,
      addressPhone,
      bankAccount,
      items: items ? JSON.stringify(items) : null,
      status: 1,
      operatorId: req.user.id,
      remark
    }, { transaction });

    await transaction.commit();

    res.status(201).json({ message: '发票开具成功', data: invoice });
  } catch (error) {
    await transaction.rollback();
    console.error('开具发票错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 作废发票
const voidInvoice = async (req, res) => {
  try {
    const { id } = req.params;

    const invoice = await Invoice.findByPk(id);
    if (!invoice) {
      return res.status(404).json({ message: '发票不存在' });
    }

    if (invoice.status === 0) {
      return res.status(400).json({ message: '该发票已作废' });
    }

    await invoice.update({ status: 0 });

    res.json({ message: '发票作废成功' });
  } catch (error) {
    console.error('作废发票错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// ==================== 收支报表 ====================

// 获取财务统计数据
const getFinanceStats = async (req, res) => {
  try {
    const { startDate, endDate, tenantId } = req.query;
    
    const whereClause = { status: 1 };
    
    if (startDate && endDate) {
      whereClause.paymentDate = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }
    
    if (tenantId) {
      whereClause.tenantId = tenantId;
    }

    // 总收入
    const totalIncome = await Payment.sum('amount', { where: whereClause });

    // 按月份统计收入
    const monthlyStats = await Payment.findAll({
      where: whereClause,
      attributes: [
        [Sequelize.fn('YEAR', Sequelize.col('paymentDate')), 'year'],
        [Sequelize.fn('MONTH', Sequelize.col('paymentDate')), 'month'],
        [Sequelize.fn('SUM', Sequelize.col('amount')), 'total']
      ],
      group: ['year', 'month'],
      order: [['year', 'DESC'], ['month', 'DESC']]
    });

    // 欠款统计
    const overdueBills = await Bill.findAll({
      where: {
        status: { [Op.in]: ['unpaid', 'partial_paid', 'overdue'] }
      },
      attributes: [
        'status',
        [Sequelize.fn('SUM', Sequelize.col('unpaidAmount')), 'total']
      ],
      group: ['status']
    });

    // 按租户统计欠款
    const tenantArrears = await Bill.findAll({
      where: {
        status: { [Op.in]: ['unpaid', 'partial_paid', 'overdue'] }
      },
      include: [
        { model: Tenant, as: 'billTenant', attributes: ['id', 'companyName'] }
      ],
      attributes: [
        'tenantId',
        [Sequelize.fn('SUM', Sequelize.col('unpaidAmount')), 'arrears']
      ],
      group: ['tenantId'],
      order: [[Sequelize.fn('SUM', Sequelize.col('unpaidAmount')), 'DESC']]
    });

    res.json({
      totalIncome: totalIncome || 0,
      monthlyStats,
      overdueBills,
      tenantArrears
    });
  } catch (error) {
    console.error('获取财务统计错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

module.exports = {
  getPayments,
  getPaymentById,
  createPayment,
  cancelPayment,
  getInvoices,
  createInvoice,
  voidInvoice,
  getFinanceStats
};
