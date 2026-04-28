import React, { useState, useEffect } from 'react';
import {
  Card,
  Tabs,
  Table,
  Button,
  Form,
  Input,
  InputNumber,
  Select,
  Modal,
  message,
  Space,
  Popconfirm,
  Tag,
  Spin,
  Typography,
  Row,
  Col
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons';
import { assetApi } from '@/services/api';
import { Building, Floor, Unit } from '@/types';
import { useAuthStore } from '@/store';

const { Title } = Typography;
const { Option } = Select;
const { TextArea } = Input;
const { Search } = Input;

const statusNames: Record<string, string> = {
  'vacant': '空置',
  'occupied': '已出租',
  'reserved': '预留',
  'maintenance': '维护中'
};

const statusColors: Record<string, string> = {
  'vacant': 'success',
  'occupied': 'processing',
  'reserved': 'warning',
  'maintenance': 'error'
};

const AssetsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('buildings');
  const [loading, setLoading] = useState(false);
  
  // 楼盘状态
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [buildingPagination, setBuildingPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [buildingModalVisible, setBuildingModalVisible] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState<Building | null>(null);
  const [buildingForm] = Form.useForm();
  const [buildingKeyword, setBuildingKeyword] = useState('');

  // 楼层状态
  const [floors, setFloors] = useState<Floor[]>([]);
  const [floorPagination, setFloorPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [floorModalVisible, setFloorModalVisible] = useState(false);
  const [editingFloor, setEditingFloor] = useState<Floor | null>(null);
  const [floorForm] = Form.useForm();
  const [floorBuildingId, setFloorBuildingId] = useState<number | undefined>();
  const [allBuildings, setAllBuildings] = useState<Building[]>([]);

  // 单元状态
  const [units, setUnits] = useState<Unit[]>([]);
  const [unitPagination, setUnitPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [unitModalVisible, setUnitModalVisible] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [unitForm] = Form.useForm();
  const [unitBuildingId, setUnitBuildingId] = useState<number | undefined>();
  const [unitFloorId, setUnitFloorId] = useState<number | undefined>();
  const [unitStatus, setUnitStatus] = useState<string | undefined>();
  const [floorsByBuilding, setFloorsByBuilding] = useState<Floor[]>([]);

  const isProperty = user?.role === 'admin' || user?.role === 'property';

  // 获取所有楼盘（用于下拉框）
  useEffect(() => {
    fetchAllBuildings();
  }, []);

  const fetchAllBuildings = async () => {
    try {
      const res = await assetApi.getAllBuildings();
      setAllBuildings(res.data);
    } catch (error) {
      console.error('获取楼盘列表失败:', error);
    }
  };

  // 获取楼盘列表
  const fetchBuildings = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const res = await assetApi.getBuildings({ page, pageSize, keyword: buildingKeyword });
      setBuildings(res.data);
      setBuildingPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取楼盘列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 获取楼层列表
  const fetchFloors = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const res = await assetApi.getFloors({ page, pageSize, buildingId: floorBuildingId });
      setFloors(res.data);
      setFloorPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取楼层列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 获取单元列表
  const fetchUnits = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const res = await assetApi.getUnits({ 
        page, 
        pageSize, 
        buildingId: unitBuildingId,
        floorId: unitFloorId,
        status: unitStatus
      });
      setUnits(res.data);
      setUnitPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取单元列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 获取楼层（根据楼盘）
  const fetchFloorsByBuilding = async (buildingId: number) => {
    try {
      const res = await assetApi.getFloorsByBuilding(buildingId);
      setFloorsByBuilding(res.data);
    } catch (error) {
      console.error('获取楼层列表失败:', error);
    }
  };

  // 标签页切换
  useEffect(() => {
    if (activeTab === 'buildings') {
      fetchBuildings();
    } else if (activeTab === 'floors') {
      fetchFloors();
    } else if (activeTab === 'units') {
      fetchUnits();
    }
  }, [activeTab]);

  // 楼盘表格列
  const buildingColumns = [
    {
      title: '楼盘名称',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: '地址',
      dataIndex: 'address',
      key: 'address',
      ellipsis: true
    },
    {
      title: '总楼层',
      dataIndex: 'totalFloors',
      key: 'totalFloors'
    },
    {
      title: '建筑类型',
      dataIndex: 'buildingType',
      key: 'buildingType'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: number) => (
        <Tag color={status === 1 ? 'success' : 'default'}>
          {status === 1 ? '启用' : '停用'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Building) => (
        <Space size="small">
          <Button 
            type="link" 
            icon={<EditOutlined />} 
            onClick={() => handleEditBuilding(record)}
            disabled={!isProperty}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个楼盘吗？"
            onConfirm={() => handleDeleteBuilding(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button 
              type="link" 
              danger 
              icon={<DeleteOutlined />}
              disabled={!isProperty}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  // 楼层表格列
  const floorColumns = [
    {
      title: '楼盘',
      dataIndex: ['building', 'name'],
      key: 'building'
    },
    {
      title: '楼层号',
      dataIndex: 'floorNumber',
      key: 'floorNumber'
    },
    {
      title: '楼层名称',
      dataIndex: 'floorName',
      key: 'floorName'
    },
    {
      title: '单元数',
      dataIndex: 'totalUnits',
      key: 'totalUnits'
    },
    {
      title: '可用单元',
      dataIndex: 'availableUnits',
      key: 'availableUnits'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: number) => (
        <Tag color={status === 1 ? 'success' : 'default'}>
          {status === 1 ? '启用' : '停用'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Floor) => (
        <Space size="small">
          <Button 
            type="link" 
            icon={<EditOutlined />} 
            onClick={() => handleEditFloor(record)}
            disabled={!isProperty}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个楼层吗？"
            onConfirm={() => handleDeleteFloor(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button 
              type="link" 
              danger 
              icon={<DeleteOutlined />}
              disabled={!isProperty}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  // 单元表格列
  const unitColumns = [
    {
      title: '楼盘',
      dataIndex: ['unitBuilding', 'name'],
      key: 'building'
    },
    {
      title: '楼层',
      dataIndex: ['floor', 'floorName'],
      key: 'floor'
    },
    {
      title: '单元编号',
      dataIndex: 'unitNumber',
      key: 'unitNumber'
    },
    {
      title: '面积(㎡)',
      dataIndex: 'area',
      key: 'area'
    },
    {
      title: '月租金(元)',
      dataIndex: 'monthlyRent',
      key: 'monthlyRent',
      render: (v: number) => v?.toLocaleString() || '-'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={statusColors[status]}>
          {statusNames[status]}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Unit) => (
        <Space size="small">
          <Button 
            type="link" 
            icon={<EditOutlined />} 
            onClick={() => handleEditUnit(record)}
            disabled={!isProperty}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个单元吗？"
            onConfirm={() => handleDeleteUnit(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button 
              type="link" 
              danger 
              icon={<DeleteOutlined />}
              disabled={!isProperty}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  // 楼盘操作
  const handleAddBuilding = () => {
    setEditingBuilding(null);
    buildingForm.resetFields();
    setBuildingModalVisible(true);
  };

  const handleEditBuilding = (building: Building) => {
    setEditingBuilding(building);
    buildingForm.setFieldsValue(building);
    setBuildingModalVisible(true);
  };

  const handleDeleteBuilding = async (id: number) => {
    try {
      await assetApi.deleteBuilding(id);
      message.success('删除成功');
      fetchBuildings();
    } catch (error) {
      console.error('删除楼盘失败:', error);
    }
  };

  const handleBuildingSubmit = async (values: any) => {
    try {
      if (editingBuilding) {
        await assetApi.updateBuilding(editingBuilding.id, values);
        message.success('更新成功');
      } else {
        await assetApi.createBuilding(values);
        message.success('创建成功');
      }
      setBuildingModalVisible(false);
      fetchBuildings();
      fetchAllBuildings();
    } catch (error) {
      console.error('保存楼盘失败:', error);
    }
  };

  // 楼层操作
  const handleAddFloor = () => {
    setEditingFloor(null);
    floorForm.resetFields();
    setFloorModalVisible(true);
  };

  const handleEditFloor = (floor: Floor) => {
    setEditingFloor(floor);
    floorForm.setFieldsValue(floor);
    setFloorModalVisible(true);
  };

  const handleDeleteFloor = async (id: number) => {
    try {
      await assetApi.deleteFloor(id);
      message.success('删除成功');
      fetchFloors();
    } catch (error) {
      console.error('删除楼层失败:', error);
    }
  };

  const handleFloorSubmit = async (values: any) => {
    try {
      if (editingFloor) {
        await assetApi.updateFloor(editingFloor.id, values);
        message.success('更新成功');
      } else {
        await assetApi.createFloor(values);
        message.success('创建成功');
      }
      setFloorModalVisible(false);
      fetchFloors();
    } catch (error) {
      console.error('保存楼层失败:', error);
    }
  };

  // 单元操作
  const handleAddUnit = () => {
    setEditingUnit(null);
    setFloorsByBuilding([]);
    unitForm.resetFields();
    setUnitModalVisible(true);
  };

  const handleEditUnit = (unit: Unit) => {
    setEditingUnit(unit);
    unitForm.setFieldsValue(unit);
    if (unit.buildingId) {
      fetchFloorsByBuilding(unit.buildingId);
    }
    setUnitModalVisible(true);
  };

  const handleDeleteUnit = async (id: number) => {
    try {
      await assetApi.deleteUnit(id);
      message.success('删除成功');
      fetchUnits();
    } catch (error) {
      console.error('删除单元失败:', error);
    }
  };

  const handleUnitSubmit = async (values: any) => {
    try {
      if (editingUnit) {
        await assetApi.updateUnit(editingUnit.id, values);
        message.success('更新成功');
      } else {
        await assetApi.createUnit(values);
        message.success('创建成功');
      }
      setUnitModalVisible(false);
      fetchUnits();
    } catch (error) {
      console.error('保存单元失败:', error);
    }
  };

  const tabItems = [
    {
      key: 'buildings',
      label: '楼盘管理',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Search
                placeholder="搜索楼盘名称"
                allowClear
                value={buildingKeyword}
                onChange={(e) => setBuildingKeyword(e.target.value)}
                onSearch={() => fetchBuildings()}
                style={{ width: 300 }}
                prefix={<SearchOutlined />}
              />
            </Col>
            <Col>
              {isProperty && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddBuilding}>
                  新增楼盘
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={buildingColumns}
            dataSource={buildings}
            rowKey="id"
            loading={loading}
            pagination={{
              ...buildingPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchBuildings(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'floors',
      label: '楼层管理',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择楼盘"
                allowClear
                value={floorBuildingId}
                onChange={(value) => setFloorBuildingId(value)}
                style={{ width: 200, marginRight: 8 }}
              >
                {allBuildings.map((building) => (
                  <Option key={building.id} value={building.id}>
                    {building.name}
                  </Option>
                ))}
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchFloors()}>
                查询
              </Button>
            </Col>
            <Col>
              {isProperty && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddFloor}>
                  新增楼层
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={floorColumns}
            dataSource={floors}
            rowKey="id"
            loading={loading}
            pagination={{
              ...floorPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchFloors(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'units',
      label: '单元管理',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择楼盘"
                allowClear
                value={unitBuildingId}
                onChange={(value) => {
                  setUnitBuildingId(value);
                  setUnitFloorId(undefined);
                  if (value) {
                    fetchFloorsByBuilding(value);
                  } else {
                    setFloorsByBuilding([]);
                  }
                }}
                style={{ width: 180, marginRight: 8 }}
              >
                {allBuildings.map((building) => (
                  <Option key={building.id} value={building.id}>
                    {building.name}
                  </Option>
                ))}
              </Select>
              <Select
                placeholder="选择楼层"
                allowClear
                value={unitFloorId}
                onChange={(value) => setUnitFloorId(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {floorsByBuilding.map((floor) => (
                  <Option key={floor.id} value={floor.id}>
                    {floor.floorName}
                  </Option>
                ))}
              </Select>
              <Select
                placeholder="选择状态"
                allowClear
                value={unitStatus}
                onChange={(value) => setUnitStatus(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(statusNames).map(([key, name]) => (
                  <Option key={key} value={key}>
                    {name}
                  </Option>
                ))}
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchUnits()}>
                查询
              </Button>
            </Col>
            <Col>
              {isProperty && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddUnit}>
                  新增单元
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={unitColumns}
            dataSource={units}
            rowKey="id"
            loading={loading}
            pagination={{
              ...unitPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchUnits(page, pageSize)
            }}
          />
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <Title level={3} style={{ margin: 0 }}>资产管理</Title>
      </div>

      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
        />
      </Card>

      {/* 楼盘模态框 */}
      <Modal
        title={editingBuilding ? '编辑楼盘' : '新增楼盘'}
        open={buildingModalVisible}
        onCancel={() => setBuildingModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={buildingForm}
          layout="vertical"
          onFinish={handleBuildingSubmit}
        >
          <Form.Item
            name="name"
            label="楼盘名称"
            rules={[{ required: true, message: '请输入楼盘名称' }]}
          >
            <Input placeholder="请输入楼盘名称" />
          </Form.Item>
          <Form.Item
            name="address"
            label="地址"
          >
            <Input placeholder="请输入地址" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="totalFloors"
                label="总楼层数"
                rules={[{ required: true, message: '请输入总楼层数' }]}
              >
                <InputNumber min={1} placeholder="请输入总楼层数" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="buildingType"
                label="建筑类型"
              >
                <Select placeholder="请选择建筑类型">
                  <Option value="写字楼">写字楼</Option>
                  <Option value="商业综合体">商业综合体</Option>
                  <Option value="产业园">产业园</Option>
                  <Option value="其他">其他</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="builtYear"
                label="建成年份"
              >
                <InputNumber min={1900} max={new Date().getFullYear()} placeholder="请输入建成年份" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="status"
                label="状态"
              >
                <Select placeholder="请选择状态">
                  <Option value={1}>启用</Option>
                  <Option value={0}>停用</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="description"
            label="描述"
          >
            <TextArea rows={3} placeholder="请输入描述" />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setBuildingModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 楼层模态框 */}
      <Modal
        title={editingFloor ? '编辑楼层' : '新增楼层'}
        open={floorModalVisible}
        onCancel={() => setFloorModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={floorForm}
          layout="vertical"
          onFinish={handleFloorSubmit}
        >
          {!editingFloor && (
            <Form.Item
              name="buildingId"
              label="所属楼盘"
              rules={[{ required: true, message: '请选择楼盘' }]}
            >
              <Select placeholder="请选择楼盘">
                {allBuildings.map((building) => (
                  <Option key={building.id} value={building.id}>
                    {building.name}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          )}
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="floorNumber"
                label="楼层号"
                rules={[{ required: true, message: '请输入楼层号' }]}
              >
                <InputNumber placeholder="请输入楼层号" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="floorName"
                label="楼层名称"
              >
                <Input placeholder="如：1F、2F" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="totalUnits"
                label="单元总数"
              >
                <InputNumber min={0} placeholder="请输入单元总数" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="totalArea"
                label="总面积(㎡)"
              >
                <InputNumber min={0} placeholder="请输入总面积" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="status"
            label="状态"
          >
            <Select placeholder="请选择状态">
              <Option value={1}>启用</Option>
              <Option value={0}>停用</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="description"
            label="描述"
          >
            <TextArea rows={3} placeholder="请输入描述" />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setFloorModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 单元模态框 */}
      <Modal
        title={editingUnit ? '编辑单元' : '新增单元'}
        open={unitModalVisible}
        onCancel={() => setUnitModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={unitForm}
          layout="vertical"
          onFinish={handleUnitSubmit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="buildingId"
                label="所属楼盘"
                rules={[{ required: true, message: '请选择楼盘' }]}
              >
                <Select
                  placeholder="请选择楼盘"
                  onChange={(value) => {
                    unitForm.setFieldValue('floorId', undefined);
                    if (value) {
                      fetchFloorsByBuilding(value);
                    } else {
                      setFloorsByBuilding([]);
                    }
                  }}
                >
                  {allBuildings.map((building) => (
                    <Option key={building.id} value={building.id}>
                      {building.name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="floorId"
                label="所属楼层"
                rules={[{ required: true, message: '请选择楼层' }]}
              >
                <Select placeholder="请选择楼层">
                  {floorsByBuilding.map((floor) => (
                    <Option key={floor.id} value={floor.id}>
                      {floor.floorName}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="unitNumber"
                label="单元编号"
                rules={[{ required: true, message: '请输入单元编号' }]}
              >
                <Input placeholder="如：101、102" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="unitType"
                label="单元类型"
              >
                <Select placeholder="请选择类型">
                  <Option value="办公室">办公室</Option>
                  <Option value="商铺">商铺</Option>
                  <Option value="仓库">仓库</Option>
                  <Option value="其他">其他</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="area"
                label="面积(㎡)"
              >
                <InputNumber min={0} placeholder="请输入面积" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="rentPerSqm"
                label="每平方米租金(元/月)"
              >
                <InputNumber min={0} placeholder="请输入单价" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="status"
            label="状态"
          >
            <Select placeholder="请选择状态">
              {Object.entries(statusNames).map(([key, name]) => (
                <Option key={key} value={key}>
                  {name}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="description"
            label="描述"
          >
            <TextArea rows={3} placeholder="请输入描述" />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setUnitModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default AssetsPage;
