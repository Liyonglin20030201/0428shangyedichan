const { Building, Floor, Unit, LeaseContract } = require('../models');
const { Op } = require('sequelize');

// ==================== 楼盘管理 ====================

// 获取楼盘列表
const getBuildings = async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword, status } = req.query;
    
    const whereClause = {};
    
    if (keyword) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${keyword}%` } },
        { address: { [Op.like]: `%${keyword}%` } }
      ];
    }
    
    if (status !== undefined && status !== '') {
      whereClause.status = status;
    }

    const { count, rows } = await Building.findAndCountAll({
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
    console.error('获取楼盘列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取所有楼盘（下拉框用）
const getAllBuildings = async (req, res) => {
  try {
    const buildings = await Building.findAll({
      where: { status: 1 },
      order: [['name', 'ASC']]
    });

    res.json({ data: buildings });
  } catch (error) {
    console.error('获取所有楼盘错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取楼盘详情
const getBuildingById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const building = await Building.findByPk(id, {
      include: [
        { model: Floor, as: 'floors', order: [['floorNumber', 'ASC']] }
      ]
    });

    if (!building) {
      return res.status(404).json({ message: '楼盘不存在' });
    }

    res.json(building);
  } catch (error) {
    console.error('获取楼盘详情错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 创建楼盘
const createBuilding = async (req, res) => {
  try {
    const { name, address, totalFloors, buildingType, builtYear, description } = req.body;

    if (!name || !totalFloors) {
      return res.status(400).json({ message: '楼盘名称和总楼层数不能为空' });
    }

    const building = await Building.create({
      name,
      address,
      totalFloors,
      buildingType,
      builtYear,
      description,
      status: 1
    });

    res.status(201).json({ message: '楼盘创建成功', data: building });
  } catch (error) {
    console.error('创建楼盘错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 更新楼盘
const updateBuilding = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, address, totalFloors, buildingType, builtYear, description, status } = req.body;

    const building = await Building.findByPk(id);
    if (!building) {
      return res.status(404).json({ message: '楼盘不存在' });
    }

    await building.update({
      name,
      address,
      totalFloors,
      buildingType,
      builtYear,
      description,
      status
    });

    res.json({ message: '楼盘更新成功', data: building });
  } catch (error) {
    console.error('更新楼盘错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 删除楼盘
const deleteBuilding = async (req, res) => {
  try {
    const { id } = req.params;

    const building = await Building.findByPk(id);
    if (!building) {
      return res.status(404).json({ message: '楼盘不存在' });
    }

    const floorCount = await Floor.count({ where: { buildingId: id } });
    if (floorCount > 0) {
      return res.status(400).json({ message: '该楼盘下存在楼层，无法删除' });
    }

    await building.destroy();

    res.json({ message: '楼盘删除成功' });
  } catch (error) {
    console.error('删除楼盘错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// ==================== 楼层管理 ====================

// 获取楼层列表
const getFloors = async (req, res) => {
  try {
    const { buildingId, page = 1, pageSize = 10 } = req.query;
    
    const whereClause = {};
    
    if (buildingId) {
      whereClause.buildingId = buildingId;
    }

    const { count, rows } = await Floor.findAndCountAll({
      where: whereClause,
      include: [
        { model: Building, as: 'building', attributes: ['id', 'name'] }
      ],
      order: [['floorNumber', 'ASC']],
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
    console.error('获取楼层列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 根据楼盘获取楼层（下拉框用）
const getFloorsByBuilding = async (req, res) => {
  try {
    const { buildingId } = req.params;
    
    const floors = await Floor.findAll({
      where: { buildingId, status: 1 },
      order: [['floorNumber', 'ASC']]
    });

    res.json({ data: floors });
  } catch (error) {
    console.error('获取楼层错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 创建楼层
const createFloor = async (req, res) => {
  try {
    const { buildingId, floorNumber, floorName, totalUnits, totalArea, description } = req.body;

    if (!buildingId || floorNumber === undefined) {
      return res.status(400).json({ message: '楼盘ID和楼层号不能为空' });
    }

    const building = await Building.findByPk(buildingId);
    if (!building) {
      return res.status(404).json({ message: '楼盘不存在' });
    }

    const existingFloor = await Floor.findOne({ 
      where: { buildingId, floorNumber } 
    });
    if (existingFloor) {
      return res.status(400).json({ message: '该楼层号已存在' });
    }

    const floor = await Floor.create({
      buildingId,
      floorNumber,
      floorName: floorName || `${floorNumber}F`,
      totalUnits,
      availableUnits: totalUnits || 0,
      totalArea,
      description,
      status: 1
    });

    res.status(201).json({ message: '楼层创建成功', data: floor });
  } catch (error) {
    console.error('创建楼层错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 更新楼层
const updateFloor = async (req, res) => {
  try {
    const { id } = req.params;
    const { floorName, totalUnits, totalArea, description, status } = req.body;

    const floor = await Floor.findByPk(id);
    if (!floor) {
      return res.status(404).json({ message: '楼层不存在' });
    }

    await floor.update({
      floorName,
      totalUnits,
      totalArea,
      description,
      status
    });

    res.json({ message: '楼层更新成功', data: floor });
  } catch (error) {
    console.error('更新楼层错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 删除楼层
const deleteFloor = async (req, res) => {
  try {
    const { id } = req.params;

    const floor = await Floor.findByPk(id);
    if (!floor) {
      return res.status(404).json({ message: '楼层不存在' });
    }

    const unitCount = await Unit.count({ where: { floorId: id } });
    if (unitCount > 0) {
      return res.status(400).json({ message: '该楼层下存在单元，无法删除' });
    }

    await floor.destroy();

    res.json({ message: '楼层删除成功' });
  } catch (error) {
    console.error('删除楼层错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// ==================== 单元管理 ====================

// 获取单元列表
const getUnits = async (req, res) => {
  try {
    const { buildingId, floorId, status, page = 1, pageSize = 10 } = req.query;
    
    const whereClause = {};
    
    if (buildingId) {
      whereClause.buildingId = buildingId;
    }
    
    if (floorId) {
      whereClause.floorId = floorId;
    }
    
    if (status) {
      whereClause.status = status;
    }

    const { count, rows } = await Unit.findAndCountAll({
      where: whereClause,
      include: [
        { model: Building, as: 'unitBuilding', attributes: ['id', 'name'] },
        { model: Floor, as: 'floor', attributes: ['id', 'floorNumber', 'floorName'] }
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
    console.error('获取单元列表错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取单元详情
const getUnitById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const unit = await Unit.findByPk(id, {
      include: [
        { model: Building, as: 'unitBuilding', attributes: ['id', 'name'] },
        { model: Floor, as: 'floor', attributes: ['id', 'floorNumber', 'floorName'] },
        { 
          model: LeaseContract, 
          as: 'unitContracts',
          where: { status: 'active' },
          required: false,
          include: [
            { model: require('../models/Tenant').default || require('../models/Tenant'), as: 'tenant' }
          ]
        }
      ]
    });

    if (!unit) {
      return res.status(404).json({ message: '单元不存在' });
    }

    res.json(unit);
  } catch (error) {
    console.error('获取单元详情错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 创建单元
const createUnit = async (req, res) => {
  try {
    const { buildingId, floorId, unitNumber, area, unitType, rentPerSqm, description } = req.body;

    if (!buildingId || !floorId || !unitNumber) {
      return res.status(400).json({ message: '楼盘ID、楼层ID和单元编号不能为空' });
    }

    const existingUnit = await Unit.findOne({ 
      where: { buildingId, floorId, unitNumber } 
    });
    if (existingUnit) {
      return res.status(400).json({ message: '该单元编号已存在' });
    }

    const monthlyRent = area && rentPerSqm ? parseFloat(area) * parseFloat(rentPerSqm) : null;

    const unit = await Unit.create({
      buildingId,
      floorId,
      unitNumber,
      area,
      unitType,
      rentPerSqm,
      monthlyRent,
      status: 'vacant',
      description
    });

    // 更新楼层可用单元数
    const floor = await Floor.findByPk(floorId);
    if (floor) {
      const totalUnits = await Unit.count({ where: { floorId } });
      const availableUnits = await Unit.count({ 
        where: { floorId, status: { [Op.in]: ['vacant', 'reserved'] } } 
      });
      await floor.update({ totalUnits, availableUnits });
    }

    res.status(201).json({ message: '单元创建成功', data: unit });
  } catch (error) {
    console.error('创建单元错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 更新单元
const updateUnit = async (req, res) => {
  try {
    const { id } = req.params;
    const { unitNumber, area, unitType, rentPerSqm, status, description } = req.body;

    const unit = await Unit.findByPk(id);
    if (!unit) {
      return res.status(404).json({ message: '单元不存在' });
    }

    const monthlyRent = area && rentPerSqm ? parseFloat(area) * parseFloat(rentPerSqm) : unit.monthlyRent;

    await unit.update({
      unitNumber,
      area,
      unitType,
      rentPerSqm,
      monthlyRent,
      status,
      description
    });

    // 更新楼层可用单元数
    if (status) {
      const floor = await Floor.findByPk(unit.floorId);
      if (floor) {
        const availableUnits = await Unit.count({ 
          where: { floorId: unit.floorId, status: { [Op.in]: ['vacant', 'reserved'] } } 
        });
        await floor.update({ availableUnits });
      }
    }

    res.json({ message: '单元更新成功', data: unit });
  } catch (error) {
    console.error('更新单元错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 删除单元
const deleteUnit = async (req, res) => {
  try {
    const { id } = req.params;

    const unit = await Unit.findByPk(id);
    if (!unit) {
      return res.status(404).json({ message: '单元不存在' });
    }

    if (unit.status === 'occupied') {
      return res.status(400).json({ message: '该单元已出租，无法删除' });
    }

    const floorId = unit.floorId;
    await unit.destroy();

    // 更新楼层可用单元数
    const floor = await Floor.findByPk(floorId);
    if (floor) {
      const totalUnits = await Unit.count({ where: { floorId } });
      const availableUnits = await Unit.count({ 
        where: { floorId, status: { [Op.in]: ['vacant', 'reserved'] } } 
      });
      await floor.update({ totalUnits, availableUnits });
    }

    res.json({ message: '单元删除成功' });
  } catch (error) {
    console.error('删除单元错误:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

module.exports = {
  getBuildings,
  getAllBuildings,
  getBuildingById,
  createBuilding,
  updateBuilding,
  deleteBuilding,
  getFloors,
  getFloorsByBuilding,
  createFloor,
  updateFloor,
  deleteFloor,
  getUnits,
  getUnitById,
  createUnit,
  updateUnit,
  deleteUnit
};
