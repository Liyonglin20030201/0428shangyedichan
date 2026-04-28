const { WorkOrder, Tenant, Unit, Building, Floor, User } = require('../models');
const { Op, Sequelize } = require('sequelize');

// 生成工单编号
const generateOrderNo = async (orderType) => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  const typePrefix = {
    'repair': 'BX',
    'cleaning': 'BJ',
    'other': 'QT'
  };
  
  const prefix = typePrefix[orderType] || 'QT';
  
  const count = await WorkOrder.count({
    where: {
      orderType,
      createdAt: {
        [Op.between]: [new Date(date.getFullYear(), date.getMonth(), date.getDate()), new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)]
      }
    }
  });
  
  return `${prefix}${year}${month}${day}${String(count + 1).padStart(4, '0')}`;
};

// 获取工单列表
const getWorkOrders = async (req, res) => {
  try {
    const { 
      page = 1, 
      pageSize = 10, 
      orderType, 
      status, 
      priority,
      assigneeId,
      reporterId,
      keyword
    } = req.query;
    
    const whereClause = {};
    
    if (orderType) {
      whereClause.orderType = orderType;
    }
    
    if (status) {
      whereClause.status = status;
    }
    
    if (priority) {
      whereClause.priority = priority;
    }
    
    if (assigneeId) {
      whereClause.assigneeId = assigneeId;
    }
    
    if (reporterId) {
      whereClause.reporterId = reporterId;
    }
    
    if (keyword) {
      whereClause[Op.or] = [
        { orderNo: { [Op.like]: `%${keyword}%` } },
        { title: { [Op.like]: `%${keyword}%` } },
        { description: { [Op.like]: `%${keyword}%` } }
      ];
    }

    const { count, rows } = await WorkOrder.findAndCountAll({
      where: whereClause,
      include: [
        { model: Tenant, as: 'orderTenant', attributes: ['id', 'companyName', 'contactPerson', 'phone'] },
        { 
          model: Unit, 
          as: 'orderUnit', 
          attributes: ['id', 'unitNumber'],
          include: [
            { model: Building, as: 'unitBuilding', attributes: ['id', 'name'] },
            { model: Floor, as: 'floor', attributes: ['id', 'floorNumber', 'floorName'] }
          ]
        },
        { model: User, as: 'reporter', attributes: ['id', 'name', 'role'] },
        { model: User, as: 'assignee', attributes: ['id', 'name', 'role'] }
      ],
      order: [
        ['priority', 'DESC'],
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
    console.error('获取工单列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取工单详情
const getWorkOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const workOrder = await WorkOrder.findByPk(id, {
      include: [
        { model: Tenant, as: 'orderTenant' },
        { 
          model: Unit, 
          as: 'orderUnit',
          include: [
            { model: Building, as: 'unitBuilding' },
            { model: Floor, as: 'floor' }
          ]
        },
        { model: User, as: 'reporter', attributes: { exclude: ['password'] } },
        { model: User, as: 'assignee', attributes: { exclude: ['password'] } }
      ]
    });

    if (!workOrder) {
      return res.status(404).json({ message: '工单不存在' });
    }

    res.json(workOrder);
  } catch (error) {
    console.error('获取工单详情错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 创建工单
const createWorkOrder = async (req, res) => {
  try {
    const { 
      orderType, 
      unitId, 
      tenantId, 
      contactPerson,
      contactPhone,
      title, 
      description, 
      priority,
      dueDate
    } = req.body;

    if (!orderType || !title) {
      return res.status(400).json({ message: '工单类型和标题不能为空' });
    }

    const orderNo = await generateOrderNo(orderType);

    const workOrder = await WorkOrder.create({
      orderNo,
      orderType,
      unitId,
      tenantId,
      contactPerson,
      contactPhone,
      title,
      description,
      priority: priority || 'medium',
      status: 'pending',
      reporterId: req.user.id,
      dueDate
    });

    const newWorkOrder = await WorkOrder.findByPk(workOrder.id, {
      include: [
        { model: Tenant, as: 'orderTenant' },
        { model: Unit, as: 'orderUnit' },
        { model: User, as: 'reporter', attributes: ['id', 'name'] }
      ]
    });

    res.status(201).json({ message: '工单创建成功', data: newWorkOrder });
  } catch (error) {
    console.error('创建工单错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 更新工单
const updateWorkOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      contactPerson,
      contactPhone,
      title, 
      description, 
      priority,
      dueDate
    } = req.body;

    const workOrder = await WorkOrder.findByPk(id);
    if (!workOrder) {
      return res.status(404).json({ message: '工单不存在' });
    }

    if (workOrder.status === 'completed' || workOrder.status === 'cancelled') {
      return res.status(400).json({ message: '该工单状态不允许修改' });
    }

    await workOrder.update({
      contactPerson,
      contactPhone,
      title,
      description,
      priority,
      dueDate
    });

    const updatedWorkOrder = await WorkOrder.findByPk(id, {
      include: [
        { model: Tenant, as: 'orderTenant' },
        { model: Unit, as: 'orderUnit' },
        { model: User, as: 'assignee', attributes: ['id', 'name'] }
      ]
    });

    res.json({ message: '工单更新成功', data: updatedWorkOrder });
  } catch (error) {
    console.error('更新工单错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 派单
const assignWorkOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { assigneeId, estimatedTime } = req.body;

    if (!assigneeId) {
      return res.status(400).json({ message: '请选择处理人' });
    }

    const workOrder = await WorkOrder.findByPk(id);
    if (!workOrder) {
      return res.status(404).json({ message: '工单不存在' });
    }

    if (workOrder.status !== 'pending' && workOrder.status !== 'assigned') {
      return res.status(400).json({ message: '该工单状态不允许派单' });
    }

    const assignee = await User.findByPk(assigneeId, { attributes: { exclude: ['password'] } });
    if (!assignee || assignee.status !== 1) {
      return res.status(400).json({ message: '处理人不存在或已禁用' });
    }

    await workOrder.update({
      assigneeId,
      estimatedTime,
      status: 'assigned'
    });

    const updatedWorkOrder = await WorkOrder.findByPk(id, {
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'role'] }
      ]
    });

    res.json({ message: '工单派单成功', data: updatedWorkOrder });
  } catch (error) {
    console.error('派单错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 开始处理工单
const startWorkOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const workOrder = await WorkOrder.findByPk(id);
    if (!workOrder) {
      return res.status(404).json({ message: '工单不存在' });
    }

    if (workOrder.status !== 'assigned') {
      return res.status(400).json({ message: '该工单状态不允许开始处理' });
    }

    await workOrder.update({
      status: 'processing'
    });

    res.json({ message: '工单状态更新成功' });
  } catch (error) {
    console.error('开始处理工单错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 完成工单
const completeWorkOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { result, cost } = req.body;

    const workOrder = await WorkOrder.findByPk(id);
    if (!workOrder) {
      return res.status(404).json({ message: '工单不存在' });
    }

    if (workOrder.status !== 'processing') {
      return res.status(400).json({ message: '该工单状态不允许完成' });
    }

    await workOrder.update({
      status: 'completed',
      completedDate: new Date(),
      result,
      cost
    });

    res.json({ message: '工单完成成功' });
  } catch (error) {
    console.error('完成工单错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 取消工单
const cancelWorkOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const workOrder = await WorkOrder.findByPk(id);
    if (!workOrder) {
      return res.status(404).json({ message: '工单不存在' });
    }

    if (workOrder.status === 'completed' || workOrder.status === 'cancelled') {
      return res.status(400).json({ message: '该工单已完成或已取消' });
    }

    await workOrder.update({
      status: 'cancelled',
      result: reason ? `取消原因: ${reason}` : workOrder.result
    });

    res.json({ message: '工单取消成功' });
  } catch (error) {
    console.error('取消工单错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取工单统计
const getWorkOrderStats = async (req, res) => {
  try {
    // 按状态统计
    const statusStats = await WorkOrder.findAll({
      attributes: [
        'status',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      group: ['status']
    });

    // 按类型统计
    const typeStats = await WorkOrder.findAll({
      attributes: [
        'orderType',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      group: ['orderType']
    });

    // 按优先级统计
    const priorityStats = await WorkOrder.findAll({
      attributes: [
        'priority',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      group: ['priority']
    });

    // 待处理和处理中工单
    const pendingOrders = await WorkOrder.count({
      where: { status: { [Op.in]: ['pending', 'assigned'] } }
    });

    const processingOrders = await WorkOrder.count({
      where: { status: 'processing' }
    });

    const completedToday = await WorkOrder.count({
      where: {
        status: 'completed',
        completedDate: {
          [Op.gte]: new Date(new Date().setHours(0, 0, 0, 0))
        }
      }
    });

    res.json({
      statusStats,
      typeStats,
      priorityStats,
      pendingOrders,
      processingOrders,
      completedToday
    });
  } catch (error) {
    console.error('获取工单统计错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

module.exports = {
  getWorkOrders,
  getWorkOrderById,
  createWorkOrder,
  updateWorkOrder,
  assignWorkOrder,
  startWorkOrder,
  completeWorkOrder,
  cancelWorkOrder,
  getWorkOrderStats
};
