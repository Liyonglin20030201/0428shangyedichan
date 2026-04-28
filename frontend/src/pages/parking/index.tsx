import React, { useState, useEffect } from 'react';
import {
  Card, Table, Button, Modal, Form, Input, InputNumber, Select, DatePicker,
  Row, Col, Statistic, Tag, message, Space, Typography, Popconfirm,
  Divider, Tabs, Badge, Progress, Descriptions, QRCode
} from 'antd';
import {
  CarOutlined, PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined,
  KeyOutlined, ClockCircleOutlined, MoneyCollectOutlined, CheckCircleOutlined,
  CarFilled, CarOutlined as ParkingOutlined, DashboardOutlined
} from '@ant-design/icons';
import { parkingApi, assetApi, leaseApi } from '@/services/api';
import { ParkingSpace, ParkingLease, ParkingTempRecord, ParkingStats, Building, Tenant } from '@/types';
import { useAuthStore } from '@/store';
import dayjs from 'dayjs';

const { Title } = Typography;
const { Option } = Select;
const { TextArea } = Input;
const { RangePicker } = DatePicker;

const spaceTypeNames: Record<string, string> = {
  'indoor': '室内',
  'outdoor': '室外',
  'underground': '地下',
  'mechanical': '机械'
};

const spaceTypeColors: Record<string, string> = {
  'indoor': 'blue',
  'outdoor': 'green',
  'underground': 'purple',
  'mechanical': 'orange'
};

const spaceStatusNames: Record<string, string> = {
  'vacant': '空置',
  'occupied_monthly': '月租占用',
  'occupied_temp': '临停占用',
  'maintenance': '维护中',
  'reserved': '预约中'
};

const spaceStatusColors: Record<string, string> = {
  'vacant': 'success',
  'occupied_monthly': 'blue',
  'occupied_temp': 'orange',
  'maintenance': 'warning',
  'reserved': 'default'
};

const leaseStatusNames: Record<string, string> = {
  'active': '生效中',
  'expired': '已到期',
  'terminated': '已解约',
  'pending': '待生效'
};

const leaseStatusColors: Record<string, string> = {
  'active': 'success',
  'expired': 'warning',
  'terminated': 'error',
  'pending': 'default'
};

const tempStatusNames: Record<string, string> = {
  'parking': '停车中',
  'pending_payment': '待缴费',
  'paid': '已缴费',
  'exited': '已出场',
  'cancelled': '已取消'
};

const tempStatusColors: Record<string, string> = {
  'parking': 'processing',
  'pending_payment': 'warning',
  'paid': 'success',
  'exited': 'default',
  'cancelled': 'error'
};

const paymentMethodNames: Record<string, string> = {
  'monthly': '月付',
  'quarterly': '季付',
  'yearly': '年付'
};

const ParkingPage: React.FC = () => {
  const { user } = useAuthStore();
  const isProperty = user?.role === 'property' || user?.role === 'admin';

  const [activeTab, setActiveTab] = useState('spaces');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<ParkingStats | null>(null);

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);

  const [spaces, setSpaces] = useState<ParkingSpace[]>([]);
  const [spacePagination, setSpacePagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [spaceBuildingId, setSpaceBuildingId] = useState<number | undefined>();
  const [spaceType, setSpaceType] = useState<string | undefined>();
  const [spaceStatus, setSpaceStatus] = useState<string | undefined>();

  const [leases, setLeases] = useState<ParkingLease[]>([]);
  const [leasePagination, setLeasePagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [leaseTenantId, setLeaseTenantId] = useState<number | undefined>();
  const [leaseStatus, setLeaseStatus] = useState<string | undefined>();

  const [tempRecords, setTempRecords] = useState<ParkingTempRecord[]>([]);
  const [tempPagination, setTempPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [tempStatus, setTempStatus] = useState<string | undefined>();
  const [tempPlateNumber, setTempPlateNumber] = useState<string | undefined>();

  const [spaceModalVisible, setSpaceModalVisible] = useState(false);
  const [editingSpace, setEditingSpace] = useState<ParkingSpace | null>(null);
  const [spaceForm] = Form.useForm();

  const [leaseModalVisible, setLeaseModalVisible] = useState(false);
  const [leaseForm] = Form.useForm();

  const [entryModalVisible, setEntryModalVisible] = useState(false);
  const [entryForm] = Form.useForm();

  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [currentTempRecord, setCurrentTempRecord] = useState<ParkingTempRecord | null>(null);

  useEffect(() => {
    fetchBuildings();
    fetchTenants();
    fetchStats();
  }, []);

  useEffect(() => {
    if (activeTab === 'spaces') {
      fetchSpaces();
    } else if (activeTab === 'leases') {
      fetchLeases();
    } else if (activeTab === 'temp') {
      fetchTempRecords();
    }
  }, [activeTab]);

  const fetchBuildings = async () => {
    try {
      const res = await assetApi.getAllBuildings();
      setBuildings(res.data);
    } catch (error) {
      console.error('获取楼盘列表失败:', error);
    }
  };

  const fetchTenants = async () => {
    try {
      const res = await leaseApi.getAllTenants();
      setTenants(res.data);
    } catch (error) {
      console.error('获取租户列表失败:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await parkingApi.getStats();
      setStats(res);
    } catch (error) {
      console.error('获取停车统计失败:', error);
    }
  };

  const fetchSpaces = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (spaceBuildingId) params.buildingId = spaceBuildingId;
      if (spaceType) params.spaceType = spaceType;
      if (spaceStatus) params.status = spaceStatus;

      const res = await parkingApi.getSpaces(params);
      setSpaces(res.data);
      setSpacePagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取车位列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLeases = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (leaseTenantId) params.tenantId = leaseTenantId;
      if (leaseStatus) params.status = leaseStatus;

      const res = await parkingApi.getLeases(params);
      setLeases(res.data);
      setLeasePagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取月租绑定列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTempRecords = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (tempStatus) params.status = tempStatus;
      if (tempPlateNumber) params.plateNumber = tempPlateNumber;

      const res = await parkingApi.getTempRecords(params);
      setTempRecords(res.data);
      setTempPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取临停记录失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSpace = () => {
    setEditingSpace(null);
    spaceForm.resetFields();
    setSpaceModalVisible(true);
  };

  const handleEditSpace = (record: ParkingSpace) => {
    setEditingSpace(record);
    spaceForm.setFieldsValue({
      ...record,
      buildingId: record.buildingId
    });
    setSpaceModalVisible(true);
  };

  const handleSpaceSubmit = async (values: any) => {
    try {
      if (editingSpace) {
        await parkingApi.updateSpace(editingSpace.id, values);
        message.success('车位更新成功');
      } else {
        await parkingApi.createSpace(values);
        message.success('车位创建成功');
      }
      setSpaceModalVisible(false);
      fetchSpaces();
      fetchStats();
    } catch (error) {
      console.error('提交失败:', error);
      message.error('操作失败');
    }
  };

  const handleDeleteSpace = async (id: number) => {
    try {
      await parkingApi.deleteSpace(id);
      message.success('车位删除成功');
      fetchSpaces();
      fetchStats();
    } catch (error) {
      console.error('删除失败:', error);
      message.error('删除失败');
    }
  };

  const handleAddLease = () => {
    leaseForm.resetFields();
    setLeaseModalVisible(true);
  };

  const handleLeaseSubmit = async (values: any) => {
    try {
      const data = {
        ...values,
        startDate: values.startDate.format('YYYY-MM-DD'),
        endDate: values.endDate.format('YYYY-MM-DD'),
        plateNumbers: values.plateNumbers ? [values.plateNumber, ...values.plateNumbers] : [values.plateNumber]
      };

      await parkingApi.createLease(data);
      message.success('月租绑定成功');
      setLeaseModalVisible(false);
      fetchLeases();
      fetchSpaces();
      fetchStats();
    } catch (error) {
      console.error('绑定失败:', error);
      message.error('绑定失败');
    }
  };

  const handleTerminateLease = async (id: number) => {
    try {
      await parkingApi.terminateLease(id);
      message.success('解约成功');
      fetchLeases();
      fetchSpaces();
      fetchStats();
    } catch (error) {
      console.error('解约失败:', error);
      message.error('解约失败');
    }
  };

  const handleAddEntry = () => {
    entryForm.resetFields();
    setEntryModalVisible(true);
  };

  const handleEntrySubmit = async (values: any) => {
    try {
      const data: any = {
        plateNumber: values.plateNumber.toUpperCase()
      };
      if (values.parkingSpaceId) {
        data.parkingSpaceId = values.parkingSpaceId;
      }
      if (values.enterTime) {
        data.enterTime = values.enterTime.toDate();
      }

      await parkingApi.createTempEntry(data);
      message.success('入场登记成功');
      setEntryModalVisible(false);
      fetchTempRecords();
      fetchSpaces();
      fetchStats();
    } catch (error) {
      console.error('登记失败:', error);
      message.error('登记失败');
    }
  };

  const handleProcessExit = async (record: ParkingTempRecord) => {
    try {
      const res = await parkingApi.processTempExit(record.id);
      message.success('出场处理成功');
      if (res.data) {
        setCurrentTempRecord(res.data);
        setQrModalVisible(true);
      }
      fetchTempRecords();
      fetchSpaces();
      fetchStats();
    } catch (error) {
      console.error('出场处理失败:', error);
      message.error('出场处理失败');
    }
  };

  const handleConfirmPayment = async (id: number) => {
    try {
      await parkingApi.confirmTempPayment(id);
      message.success('缴费确认成功');
      setQrModalVisible(false);
      fetchTempRecords();
      fetchSpaces();
      fetchStats();
    } catch (error) {
      console.error('确认缴费失败:', error);
      message.error('确认缴费失败');
    }
  };

  const spaceColumns = [
    {
      title: '车位编号',
      dataIndex: 'spaceNo',
      key: 'spaceNo'
    },
    {
      title: '所属楼盘',
      dataIndex: ['spaceBuilding', 'name'],
      key: 'building'
    },
    {
      title: '车位类型',
      dataIndex: 'spaceType',
      key: 'spaceType',
      render: (type: string) => (
        <Tag color={spaceTypeColors[type]}>
          {spaceTypeNames[type]}
        </Tag>
      )
    },
    {
      title: '位置',
      dataIndex: 'location',
      key: 'location'
    },
    {
      title: '月租费(元/月)',
      dataIndex: 'monthlyFee',
      key: 'monthlyFee',
      render: (v: number) => v?.toLocaleString() || 0
    },
    {
      title: '临停费(元/小时)',
      dataIndex: 'tempFeePerHour',
      key: 'tempFeePerHour',
      render: (v: number) => v?.toLocaleString() || 0
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={spaceStatusColors[status]}>
          {spaceStatusNames[status]}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: ParkingSpace) => (
        <Space>
          {isProperty && (
            <>
              <Button type="link" icon={<EditOutlined />} onClick={() => handleEditSpace(record)}>
                编辑
              </Button>
              {record.status === 'vacant' && (
                <Popconfirm title="确定删除该车？" onConfirm={() => handleDeleteSpace(record.id)}>
                  <Button type="link" danger icon={<DeleteOutlined />}>
                    删除
                  </Button>
                </Popconfirm>
              )}
            </>
          )}
        </Space>
      )
    }
  ];

  const leaseColumns = [
    {
      title: '租赁编号',
      dataIndex: 'leaseNo',
      key: 'leaseNo'
    },
    {
      title: '车位',
      dataIndex: ['parkingSpace', 'spaceNo'],
      key: 'spaceNo',
      render: (v: string, record: ParkingLease) => (
        <div>
          {v}
          <div style={{ fontSize: '12px', color: '#999' }}>
            {record.parkingSpace?.spaceBuilding?.name}
          </div>
        </div>
      )
    },
    {
      title: '租户',
      dataIndex: ['leaseTenant', 'companyName'],
      key: 'tenant'
    },
    {
      title: '车牌号',
      dataIndex: 'plateNumber',
      key: 'plateNumber',
      render: (v: string, record: ParkingLease) => (
        <div>
          <Tag color="blue">{v}</Tag>
          {record.plateNumbers && record.plateNumbers.length > 1 && (
            <div style={{ fontSize: '12px', color: '#999' }}>
              多牌: {record.plateNumbers.filter(p => p !== v).join(', ')}
            </div>
          )}
        </div>
      )
    },
    {
      title: '租赁期限',
      key: 'period',
      render: (_: any, record: ParkingLease) => (
        <div>
          <div>{record.startDate}</div>
          <div style={{ fontSize: '12px', color: '#999' }}>至 {record.endDate}</div>
        </div>
      )
    },
    {
      title: '月租费',
      dataIndex: 'monthlyFee',
      key: 'monthlyFee',
      render: (v: number) => `¥${v?.toLocaleString() || 0}/月`
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={leaseStatusColors[status]}>
          {leaseStatusNames[status]}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: ParkingLease) => (
        <Space>
          {isProperty && record.status === 'active' && (
            <Popconfirm title="确定解约该月租绑定？" onConfirm={() => handleTerminateLease(record.id)}>
              <Button type="link" danger icon={<DeleteOutlined />}>
                解约
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ];

  const tempColumns = [
    {
      title: '记录编号',
      dataIndex: 'recordNo',
      key: 'recordNo'
    },
    {
      title: '车牌号',
      dataIndex: 'plateNumber',
      key: 'plateNumber',
      render: (v: string) => <Tag color="blue">{v}</Tag>
    },
    {
      title: '入场时间',
      dataIndex: 'enterTime',
      key: 'enterTime',
      render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '出场时间',
      dataIndex: 'exitTime',
      key: 'exitTime',
      render: (v: string) => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-'
    },
    {
      title: '停车时长',
      dataIndex: 'totalMinutes',
      key: 'totalMinutes',
      render: (v: number) => {
        if (!v) return '-';
        const hours = Math.floor(v / 60);
        const mins = v % 60;
        return `${hours}小时${mins}分钟`;
      }
    },
    {
      title: '应付金额',
      dataIndex: 'actualAmount',
      key: 'actualAmount',
      render: (v: number) => v !== undefined && v !== null ? `¥${v}` : '-'
    },
    {
      title: '已付金额',
      dataIndex: 'paidAmount',
      key: 'paidAmount',
      render: (v: number) => v ? `¥${v}` : '-'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={tempStatusColors[status]}>
          {tempStatusNames[status]}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: ParkingTempRecord) => (
        <Space>
          {isProperty && record.status === 'parking' && (
            <Button type="link" onClick={() => handleProcessExit(record)}>
              出场
            </Button>
          )}
          {isProperty && record.status === 'pending_payment' && (
            <>
              <Button 
                type="link" 
                onClick={() => {
                  setCurrentTempRecord(record);
                  setQrModalVisible(true);
                }}
              >
                查看二维码
              </Button>
              <Button type="link" onClick={() => handleConfirmPayment(record.id)}>
                确认缴费
              </Button>
            </>
          )}
        </Space>
      )
    }
  ];

  const tabItems = [
    {
      key: 'spaces',
      label: '车位管理',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择楼盘"
                allowClear
                value={spaceBuildingId}
                onChange={(value) => setSpaceBuildingId(value)}
                style={{ width: 150, marginRight: 8 }}
              >
                {buildings.map((b) => (
                  <Option key={b.id} value={b.id}>{b.name}</Option>
                ))}
              </Select>
              <Select
                placeholder="选择类型"
                allowClear
                value={spaceType}
                onChange={(value) => setSpaceType(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(spaceTypeNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Select
                placeholder="选择状态"
                allowClear
                value={spaceStatus}
                onChange={(value) => setSpaceStatus(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(spaceStatusNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchSpaces()}>
                查询
              </Button>
            </Col>
            <Col>
              {isProperty && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddSpace}>
                  新增车位
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={spaceColumns}
            dataSource={spaces}
            rowKey="id"
            loading={loading}
            pagination={{
              ...spacePagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchSpaces(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'leases',
      label: '月租绑定',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择租户"
                allowClear
                value={leaseTenantId}
                onChange={(value) => setLeaseTenantId(value)}
                style={{ width: 200, marginRight: 8 }}
              >
                {tenants.map((t) => (
                  <Option key={t.id} value={t.id}>{t.companyName}</Option>
                ))}
              </Select>
              <Select
                placeholder="选择状态"
                allowClear
                value={leaseStatus}
                onChange={(value) => setLeaseStatus(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(leaseStatusNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchLeases()}>
                查询
              </Button>
            </Col>
            <Col>
              {isProperty && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddLease}>
                  新增绑定
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={leaseColumns}
            dataSource={leases}
            rowKey="id"
            loading={loading}
            pagination={{
              ...leasePagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchLeases(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'temp',
      label: '临时停车',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Input
                placeholder="输入车牌号查询"
                value={tempPlateNumber}
                onChange={(e) => setTempPlateNumber(e.target.value)}
                style={{ width: 180, marginRight: 8 }}
                allowClear
              />
              <Select
                placeholder="选择状态"
                allowClear
                value={tempStatus}
                onChange={(value) => setTempStatus(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(tempStatusNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchTempRecords()}>
                查询
              </Button>
            </Col>
            <Col>
              {isProperty && (
                <Button type="primary" icon={<CarOutlined />} onClick={handleAddEntry}>
                  入场登记
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={tempColumns}
            dataSource={tempRecords}
            rowKey="id"
            loading={loading}
            pagination={{
              ...tempPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchTempRecords(page, pageSize)
            }}
          />
        </div>
      )
    }
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        <CarOutlined style={{ marginRight: 8 }} />
        停车管理
      </Title>

      {stats && (
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col span={4}>
            <Card>
              <Statistic
                title="车位总数"
                value={stats.totalSpaces}
                prefix={<ParkingOutlined />}
              />
              <Progress 
                percent={Math.round(stats.occupancyRate)} 
                status="active"
                style={{ marginTop: 12 }}
              />
              <div style={{ fontSize: '12px', color: '#666', marginTop: 4 }}>
                占用率: {stats.occupancyRate}%
              </div>
            </Card>
          </Col>
          <Col span={4}>
            <Card>
              <Statistic
                title="空置车位"
                value={stats.vacantSpaces}
                valueStyle={{ color: '#52c41a' }}
              />
            </Card>
          </Col>
          <Col span={4}>
            <Card>
              <Statistic
                title="月租占用"
                value={stats.monthlySpaces}
                valueStyle={{ color: '#1890ff' }}
              />
            </Card>
          </Col>
          <Col span={4}>
            <Card>
              <Statistic
                title="临停占用"
                value={stats.tempSpaces}
                valueStyle={{ color: '#fa8c16' }}
              />
            </Card>
          </Col>
          <Col span={4}>
            <Card>
              <Statistic
                title="正在停车"
                value={stats.parkingNow}
                valueStyle={{ color: '#1890ff' }}
                prefix={<Badge status="processing" />}
              />
            </Card>
          </Col>
          <Col span={4}>
            <Card>
              <Statistic
                title="今日收入"
                value={stats.todayIncome}
                precision={2}
                prefix="¥"
                valueStyle={{ color: '#52c41a' }}
              />
            </Card>
          </Col>
        </Row>
      )}

      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
        />
      </Card>

      <Modal
        title={editingSpace ? '编辑车位' : '新增车位'}
        open={spaceModalVisible}
        onCancel={() => setSpaceModalVisible(false)}
        footer={null}
        width={700}
      >
        <Form
          form={spaceForm}
          layout="vertical"
          onFinish={handleSpaceSubmit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="buildingId"
                label="所属楼盘"
                rules={[{ required: true, message: '请选择楼盘' }]}
              >
                <Select placeholder="请选择楼盘">
                  {buildings.map((b) => (
                    <Option key={b.id} value={b.id}>{b.name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="spaceNo"
                label="车位编号"
                rules={[{ required: true, message: '请输入车位编号' }]}
              >
                <Input placeholder="请输入车位编号，如：B1-123" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="spaceType"
                label="车位类型"
                rules={[{ required: true, message: '请选择车位类型' }]}
                initialValue="indoor"
              >
                <Select placeholder="请选择车位类型">
                  {Object.entries(spaceTypeNames).map(([key, name]) => (
                    <Option key={key} value={key}>{name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="area"
                label="车位面积(㎡)"
              >
                <InputNumber placeholder="请输入面积" style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="location"
            label="位置描述"
          >
            <Input placeholder="请输入位置描述" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="monthlyFee"
                label="月租费(元/月)"
                initialValue={0}
              >
                <InputNumber placeholder="月租费" style={{ width: '100%' }} min={0} precision={2} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="tempFeePerHour"
                label="临停费(元/小时)"
                initialValue={10}
              >
                <InputNumber placeholder="临停费" style={{ width: '100%' }} min={0} precision={2} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="tempFreeMinutes"
                label="免费时长(分钟)"
                initialValue={30}
              >
                <InputNumber placeholder="免费时长" style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="tempMaxDailyFee"
                label="单日最高费用"
              >
                <InputNumber placeholder="留空则不限制" style={{ width: '100%' }} min={0} precision={2} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="status"
                label="状态"
                initialValue="vacant"
              >
                <Select>
                  {Object.entries(spaceStatusNames).map(([key, name]) => (
                    <Option key={key} value={key}>{name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="description"
            label="备注"
          >
            <TextArea rows={2} placeholder="请输入备注" />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setSpaceModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="新增月租绑定"
        open={leaseModalVisible}
        onCancel={() => setLeaseModalVisible(false)}
        footer={null}
        width={700}
      >
        <Form
          form={leaseForm}
          layout="vertical"
          onFinish={handleLeaseSubmit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="parkingSpaceId"
                label="选择车位"
                rules={[{ required: true, message: '请选择车位' }]}
              >
                <Select placeholder="请选择空置车位">
                  {spaces.filter(s => s.status === 'vacant').map((s) => (
                    <Option key={s.id} value={s.id}>
                      {s.spaceNo} - {s.spaceBuilding?.name} (¥{s.monthlyFee}/月)
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="tenantId"
                label="选择租户"
                rules={[{ required: true, message: '请选择租户' }]}
              >
                <Select placeholder="请选择租户">
                  {tenants.map((t) => (
                    <Option key={t.id} value={t.id}>{t.companyName}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="plateNumber"
                label="主车牌号"
                rules={[{ required: true, message: '请输入车牌号' }]}
              >
                <Input placeholder="请输入车牌号，如：京A12345" style={{ textTransform: 'uppercase' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="paymentMethod"
                label="缴费方式"
                initialValue="monthly"
              >
                <Select>
                  {Object.entries(paymentMethodNames).map(([key, name]) => (
                    <Option key={key} value={key}>{name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="startDate"
                label="开始日期"
                rules={[{ required: true, message: '请选择开始日期' }]}
              >
                <DatePicker style={{ width: '100%' }} placeholder="请选择开始日期" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="endDate"
                label="结束日期"
                rules={[{ required: true, message: '请选择结束日期' }]}
              >
                <DatePicker style={{ width: '100%' }} placeholder="请选择结束日期" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="monthlyFee"
            label="月租费用(元/月)"
          >
            <InputNumber placeholder="留空则使用车位默认费用" style={{ width: '100%' }} min={0} precision={2} />
          </Form.Item>
          <Form.Item
            name="description"
            label="备注"
          >
            <TextArea rows={2} placeholder="请输入备注" />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setLeaseModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="入场登记"
        open={entryModalVisible}
        onCancel={() => setEntryModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form
          form={entryForm}
          layout="vertical"
          onFinish={handleEntrySubmit}
        >
          <Form.Item
            name="plateNumber"
            label="车牌号"
            rules={[{ required: true, message: '请输入车牌号' }]}
          >
            <Input placeholder="请输入车牌号" style={{ textTransform: 'uppercase' }} />
          </Form.Item>
          <Form.Item
            name="parkingSpaceId"
            label="车位(可选)"
          >
            <Select placeholder="非固定车位可留空" allowClear>
              {spaces.filter(s => s.status === 'vacant').map((s) => (
                <Option key={s.id} value={s.id}>
                  {s.spaceNo} - {s.spaceBuilding?.name}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="enterTime"
            label="入场时间"
          >
            <DatePicker
              showTime
              style={{ width: '100%' }}
              placeholder="留空则使用当前时间"
            />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setEntryModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="缴费二维码"
        open={qrModalVisible}
        onCancel={() => setQrModalVisible(false)}
        footer={null}
        width={400}
      >
        {currentTempRecord && (
          <div style={{ textAlign: 'center' }}>
            <Descriptions bordered size="small" column={1} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="车牌号">
                <Tag color="blue">{currentTempRecord.plateNumber}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="停车时长">
                {currentTempRecord.totalMinutes 
                  ? `${Math.floor(currentTempRecord.totalMinutes / 60)}小时${currentTempRecord.totalMinutes % 60}分钟`
                  : '-'
                }
              </Descriptions.Item>
              <Descriptions.Item label="应付金额">
                <span style={{ fontSize: 24, color: '#f5222d', fontWeight: 'bold' }}>
                  ¥{currentTempRecord.actualAmount || 0}
                </span>
              </Descriptions.Item>
            </Descriptions>
            
            <div style={{ padding: 20, background: '#fff', display: 'inline-block', borderRadius: 8 }}>
              {currentTempRecord.qrCodeData ? (
                <QRCode
                  value={currentTempRecord.qrCodeData}
                  size={180}
                />
              ) : (
                <QRCode
                  value={`parking:pay:${currentTempRecord.id}:${currentTempRecord.actualAmount}`}
                  size={180}
                />
              )}
            </div>
            
            <div style={{ marginTop: 16, color: '#999', fontSize: 12 }}>
              请扫描二维码完成支付
            </div>
            
            {currentTempRecord.qrCodeExpireTime && (
              <div style={{ color: '#ff4d4f', fontSize: 12, marginTop: 4 }}>
                二维码有效期至: {dayjs(currentTempRecord.qrCodeExpireTime).format('YYYY-MM-DD HH:mm')}
              </div>
            )}

            <Divider />

            {isProperty && (
              <Button 
                type="primary" 
                size="large" 
                icon={<CheckCircleOutlined />}
                onClick={() => handleConfirmPayment(currentTempRecord.id)}
              >
                线下确认缴费
              </Button>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ParkingPage;
