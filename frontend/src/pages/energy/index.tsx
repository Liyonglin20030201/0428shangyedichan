import React, { useState, useEffect } from 'react';
import {
  Card, Table, Button, Modal, Form, Input, InputNumber, Select, DatePicker,
  Row, Col, Statistic, Tag, message, Space, Typography, Popconfirm,
  Divider, Tabs, Descriptions, Progress, Alert, Radio
} from 'antd';
import {
  ThunderboltOutlined, PlusOutlined, SearchOutlined, EditOutlined,
  WarningOutlined, RiseOutlined, FallOutlined, ToolOutlined,
  CheckCircleOutlined, ClockCircleOutlined, DashboardOutlined
} from '@ant-design/icons';
import { energyApi, assetApi, leaseApi, workOrderApi } from '@/services/api';
import { 
  EnergyMeter, EnergyReading, EnergyAlert, EnergyStats, EnergyRate,
  Unit, Tenant, WorkOrder
} from '@/types';
import { useAuthStore } from '@/store';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const meterTypeNames: Record<string, string> = {
  'electricity': '电表',
  'water': '水表',
  'gas': '燃气表'
};

const meterTypeColors: Record<string, string> = {
  'electricity': 'orange',
  'water': 'blue',
  'gas': 'green'
};

const meterTypeIcons: Record<string, React.ReactNode> = {
  'electricity': <ThunderboltOutlined />,
  'water': <span style={{ color: '#1890ff' }}>💧</span>,
  'gas': <span style={{ color: '#52c41a' }}>🔥</span>
};

const meterStatusNames: Record<string, string> = {
  'active': '在用',
  'inactive': '停用',
  'maintenance': '维护中',
  'replaced': '已更换'
};

const meterStatusColors: Record<string, string> = {
  'active': 'success',
  'inactive': 'default',
  'maintenance': 'warning',
  'replaced': 'error'
};

const alertTypeNames: Record<string, string> = {
  'usage_spike': '用量突增',
  'usage_drop': '用量突降',
  'negative_usage': '负用量',
  'abnormal_reading': '读数异常',
  'threshold_exceed': '阈值超标'
};

const alertLevelNames: Record<string, string> = {
  'low': '低',
  'medium': '中',
  'high': '高',
  'urgent': '紧急'
};

const alertLevelColors: Record<string, string> = {
  'low': 'default',
  'medium': 'warning',
  'high': 'error',
  'urgent': 'red'
};

const alertStatusNames: Record<string, string> = {
  'pending': '待处理',
  'investigating': '排查中',
  'resolved': '已解决',
  'dismissed': '已忽略'
};

const alertStatusColors: Record<string, string> = {
  'pending': 'error',
  'investigating': 'warning',
  'resolved': 'success',
  'dismissed': 'default'
};

const rateTypeNames: Record<string, string> = {
  'flat': '单一单价',
  'tiered': '阶梯计价',
  'time_of_use': '分时计价'
};

const EnergyPage: React.FC = () => {
  const { user } = useAuthStore();
  const isProperty = user?.role === 'property' || user?.role === 'admin';

  const [activeTab, setActiveTab] = useState('meters');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<EnergyStats | null>(null);

  const [units, setUnits] = useState<Unit[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);

  const [meters, setMeters] = useState<EnergyMeter[]>([]);
  const [meterPagination, setMeterPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [meterType, setMeterType] = useState<string | undefined>();
  const [meterStatus, setMeterStatus] = useState<string | undefined>();

  const [readings, setReadings] = useState<EnergyReading[]>([]);
  const [readingPagination, setReadingPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [readingMeterId, setReadingMeterId] = useState<number | undefined>();
  const [readingStatus, setReadingStatus] = useState<string | undefined>();

  const [alerts, setAlerts] = useState<EnergyAlert[]>([]);
  const [alertPagination, setAlertPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [alertLevel, setAlertLevel] = useState<string | undefined>();
  const [alertStatus, setAlertStatus] = useState<string | undefined>();

  const [rates, setRates] = useState<EnergyRate[]>([]);

  const [meterModalVisible, setMeterModalVisible] = useState(false);
  const [meterForm] = Form.useForm();

  const [readingModalVisible, setReadingModalVisible] = useState(false);
  const [readingForm] = Form.useForm();

  const [alertDetailVisible, setAlertDetailVisible] = useState(false);
  const [currentAlert, setCurrentAlert] = useState<EnergyAlert | null>(null);

  useEffect(() => {
    fetchUnits();
    fetchTenants();
    fetchStats();
    fetchRates();
  }, []);

  useEffect(() => {
    if (activeTab === 'meters') {
      fetchMeters();
    } else if (activeTab === 'readings') {
      fetchReadings();
    } else if (activeTab === 'alerts') {
      fetchAlerts();
    }
  }, [activeTab]);

  const fetchUnits = async () => {
    try {
      const res = await assetApi.getUnits({ pageSize: 1000 });
      setUnits(res.data);
    } catch (error) {
      console.error('获取单元列表失败:', error);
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
      const res = await energyApi.getStats();
      setStats(res);
    } catch (error) {
      console.error('获取能耗统计失败:', error);
    }
  };

  const fetchRates = async () => {
    try {
      const res = await energyApi.getRates({ isActive: true });
      setRates(res.data);
    } catch (error) {
      console.error('获取费率列表失败:', error);
    }
  };

  const fetchMeters = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (meterType) params.meterType = meterType;
      if (meterStatus) params.status = meterStatus;

      const res = await energyApi.getMeters(params);
      setMeters(res.data);
      setMeterPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取表具列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReadings = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (readingMeterId) params.meterId = readingMeterId;
      if (readingStatus) params.status = readingStatus;

      const res = await energyApi.getReadings(params);
      setReadings(res.data);
      setReadingPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取抄表记录失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAlerts = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (alertLevel) params.alertLevel = alertLevel;
      if (alertStatus) params.status = alertStatus;

      const res = await energyApi.getAlerts(params);
      setAlerts(res.data);
      setAlertPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取告警列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMeter = () => {
    meterForm.resetFields();
    setMeterModalVisible(true);
  };

  const handleMeterSubmit = async (values: any) => {
    try {
      const data = {
        ...values,
        initialReading: values.initialReading || 0,
        currentReading: values.initialReading || 0,
        multiplier: values.multiplier || 1
      };

      await energyApi.createMeter(data);
      message.success('表具创建成功');
      setMeterModalVisible(false);
      fetchMeters();
    } catch (error) {
      console.error('创建表具失败:', error);
      message.error('创建表具失败');
    }
  };

  const handleAddReading = () => {
    readingForm.resetFields();
    setReadingModalVisible(true);
  };

  const handleReadingSubmit = async (values: any) => {
    try {
      const data = {
        ...values,
        readingDate: values.readingDate.format('YYYY-MM-DD'),
        billPeriod: values.billPeriod || dayjs(values.readingDate).format('YYYY-MM')
      };

      const res = await energyApi.createReading(data);
      message.success(res.hasAnomalies ? '抄表成功，存在异常用量' : '抄表成功');
      
      if (res.hasAnomalies) {
        message.warning(`检测到 ${res.anomalies?.length || 0} 个异常，请查看告警列表`);
      }

      setReadingModalVisible(false);
      fetchReadings();
      fetchAlerts();
      fetchStats();
    } catch (error) {
      console.error('抄表失败:', error);
      message.error('抄表失败');
    }
  };

  const handleCreateWorkOrder = async (alert: EnergyAlert) => {
    try {
      const res = await energyApi.createWorkOrderFromAlert(alert.id);
      message.success(`排查工单创建成功: ${res.workOrderNo}`);
      fetchAlerts();
    } catch (error) {
      console.error('创建工单失败:', error);
      message.error('创建工单失败');
    }
  };

  const handleViewAlertDetail = (alert: EnergyAlert) => {
    setCurrentAlert(alert);
    setAlertDetailVisible(true);
  };

  const meterColumns = [
    {
      title: '表具编号',
      dataIndex: 'meterNo',
      key: 'meterNo'
    },
    {
      title: '类型',
      dataIndex: 'meterType',
      key: 'meterType',
      render: (type: string) => (
        <Tag color={meterTypeColors[type]} icon={meterTypeIcons[type]}>
          {meterTypeNames[type]}
        </Tag>
      )
    },
    {
      title: '关联单元',
      dataIndex: ['meterUnit', 'unitNumber'],
      key: 'unit',
      render: (v: string, record: EnergyMeter) => (
        <div>
          {v}
          {record.meterUnit?.unitBuilding && (
            <div style={{ fontSize: '12px', color: '#999' }}>
              {record.meterUnit.unitBuilding.name}
            </div>
          )}
        </div>
      )
    },
    {
      title: '租户',
      dataIndex: ['meterTenant', 'companyName'],
      key: 'tenant'
    },
    {
      title: '当前读数',
      dataIndex: 'currentReading',
      key: 'currentReading',
      render: (v: number, record: EnergyMeter) => (
        <div>
          <strong>{v}</strong> {record.unit}
          <div style={{ fontSize: '12px', color: '#999' }}>
            倍率: x{record.multiplier}
          </div>
        </div>
      )
    },
    {
      title: '计费方式',
      dataIndex: 'rateType',
      key: 'rateType',
      render: (type: string, record: EnergyMeter) => (
        <div>
          {rateTypeNames[type]}
          {record.flatRate && (
            <div style={{ fontSize: '12px', color: '#999' }}>
              单价: ¥{record.flatRate}/{record.unit}
            </div>
          )}
        </div>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={meterStatusColors[status]}>
          {meterStatusNames[status]}
        </Tag>
      )
    }
  ];

  const readingColumns = [
    {
      title: '抄表编号',
      dataIndex: 'readingNo',
      key: 'readingNo'
    },
    {
      title: '表具',
      dataIndex: ['meter', 'meterNo'],
      key: 'meterNo',
      render: (v: string, record: EnergyReading) => (
        <div>
          {v}
          {record.meter && (
            <Tag color={meterTypeColors[record.meter.meterType]} style={{ marginLeft: 8 }}>
              {meterTypeNames[record.meter.meterType]}
            </Tag>
          )}
        </div>
      )
    },
    {
      title: '抄表日期',
      dataIndex: 'readingDate',
      key: 'readingDate'
    },
    {
      title: '账期',
      dataIndex: 'billPeriod',
      key: 'billPeriod'
    },
    {
      title: '读数',
      key: 'reading',
      render: (_: any, record: EnergyReading) => (
        <div>
          <div>{record.previousReading} → {record.currentReading}</div>
          <div style={{ fontSize: '12px', color: '#999' }}>
            用量: {record.usage} → 实际用量: {record.actualUsage}
          </div>
        </div>
      )
    },
    {
      title: '金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (v: number) => <span style={{ color: '#f5222d', fontWeight: 'bold' }}>¥{v}</span>
    },
    {
      title: '异常',
      dataIndex: 'isAbnormal',
      key: 'isAbnormal',
      render: (v: boolean, record: EnergyReading) => (
        v ? (
          <Tag color="error" icon={<WarningOutlined />}>
            异常
          </Tag>
        ) : (
          <Tag color="success">正常</Tag>
        )
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status'
    }
  ];

  const alertColumns = [
    {
      title: '告警编号',
      dataIndex: 'alertNo',
      key: 'alertNo'
    },
    {
      title: '类型',
      dataIndex: 'alertType',
      key: 'alertType',
      render: (type: string) => (
        <Tag>{alertTypeNames[type]}</Tag>
      )
    },
    {
      title: '级别',
      dataIndex: 'alertLevel',
      key: 'alertLevel',
      render: (level: string) => (
        <Tag color={alertLevelColors[level]}>
          {alertLevelNames[level]}
        </Tag>
      )
    },
    {
      title: '表具',
      dataIndex: ['meter', 'meterNo'],
      key: 'meterNo',
      render: (v: string, record: EnergyAlert) => (
        <div>
          {v}
          {record.meter && (
            <Tag color={meterTypeColors[record.meter.meterType]} style={{ marginLeft: 8 }}>
              {meterTypeNames[record.meter.meterType]}
            </Tag>
          )}
        </div>
      )
    },
    {
      title: '用量变化',
      key: 'usage',
      render: (_: any, record: EnergyAlert) => (
        <div>
          <div>
            本期: {record.currentUsage}
            {record.previousUsage && (
              <span style={{ marginLeft: 8 }}>上期: {record.previousUsage}</span>
            )}
          </div>
          {record.changeRate !== undefined && (
            <div style={{ fontSize: '12px' }}>
              {record.changeRate > 0 ? (
                <span style={{ color: '#f5222d' }}>
                  <RiseOutlined /> +{record.changeRate.toFixed(2)}%
                </span>
              ) : (
                <span style={{ color: '#52c41a' }}>
                  <FallOutlined /> {record.changeRate.toFixed(2)}%
                </span>
              )}
            </div>
          )}
        </div>
      )
    },
    {
      title: '告警消息',
      dataIndex: 'alertMessage',
      key: 'alertMessage',
      ellipsis: true
    },
    {
      title: '工单',
      dataIndex: 'workOrderCreated',
      key: 'workOrder',
      render: (v: boolean, record: EnergyAlert) => (
        v ? (
          <Tag color="blue">已创建工单</Tag>
        ) : (
          <Tag color="default">未创建</Tag>
        )
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={alertStatusColors[status]}>
          {alertStatusNames[status]}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: EnergyAlert) => (
        <Space>
          <Button type="link" onClick={() => handleViewAlertDetail(record)}>
            详情
          </Button>
          {isProperty && record.status === 'pending' && !record.workOrderCreated && (
            <Button 
              type="link" 
              icon={<ToolOutlined />}
              onClick={() => handleCreateWorkOrder(record)}
            >
              生成排查工单
            </Button>
          )}
        </Space>
      )
    }
  ];

  const tabItems = [
    {
      key: 'meters',
      label: '表具管理',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择类型"
                allowClear
                value={meterType}
                onChange={(value) => setMeterType(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(meterTypeNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Select
                placeholder="选择状态"
                allowClear
                value={meterStatus}
                onChange={(value) => setMeterStatus(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(meterStatusNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchMeters()}>
                查询
              </Button>
            </Col>
            <Col>
              {isProperty && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddMeter}>
                  新增表具
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={meterColumns}
            dataSource={meters}
            rowKey="id"
            loading={loading}
            pagination={{
              ...meterPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchMeters(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'readings',
      label: '抄表记录',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择表具"
                allowClear
                value={readingMeterId}
                onChange={(value) => setReadingMeterId(value)}
                style={{ width: 200, marginRight: 8 }}
              >
                {meters.map((m) => (
                  <Option key={m.id} value={m.id}>
                    {m.meterNo} - {meterTypeNames[m.meterType]}
                  </Option>
                ))}
              </Select>
              <Select
                placeholder="选择状态"
                allowClear
                value={readingStatus}
                onChange={(value) => setReadingStatus(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                <Option value="pending">待确认</Option>
                <Option value="confirmed">已确认</Option>
                <Option value="billed">已出账</Option>
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchReadings()}>
                查询
              </Button>
            </Col>
            <Col>
              {isProperty && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddReading}>
                  新增抄表
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={readingColumns}
            dataSource={readings}
            rowKey="id"
            loading={loading}
            pagination={{
              ...readingPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchReadings(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'alerts',
      label: '能耗告警',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择级别"
                allowClear
                value={alertLevel}
                onChange={(value) => setAlertLevel(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(alertLevelNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Select
                placeholder="选择状态"
                allowClear
                value={alertStatus}
                onChange={(value) => setAlertStatus(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(alertStatusNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchAlerts()}>
                查询
              </Button>
            </Col>
          </Row>

          <Table
            columns={alertColumns}
            dataSource={alerts}
            rowKey="id"
            loading={loading}
            pagination={{
              ...alertPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchAlerts(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'stats',
      label: '能耗分析',
      children: (
        <div>
          {stats && (
            <div>
              <Card title={`统计周期: ${stats.currentPeriod}`} style={{ marginBottom: 16 }}>
                <Row gutter={16}>
                  <Col span={6}>
                    <Card>
                      <Statistic
                        title="用电量"
                        value={stats.current.electricity}
                        suffix="kWh"
                        valueStyle={{ color: '#fa8c16' }}
                      />
                      <div style={{ marginTop: 12 }}>
                        {stats.lastMonth.momRate.electricity !== undefined && (
                          <div>
                            环比: 
                            {stats.lastMonth.momRate.electricity > 0 ? (
                              <span style={{ color: '#f5222d', marginLeft: 8 }}>
                                <RiseOutlined /> +{stats.lastMonth.momRate.electricity.toFixed(2)}%
                              </span>
                            ) : (
                              <span style={{ color: '#52c41a', marginLeft: 8 }}>
                                <FallOutlined /> {stats.lastMonth.momRate.electricity.toFixed(2)}%
                              </span>
                            )}
                          </div>
                        )}
                        {stats.lastYear.yoyRate.electricity !== undefined && (
                          <div style={{ marginTop: 4 }}>
                            同比:
                            {stats.lastYear.yoyRate.electricity > 0 ? (
                              <span style={{ color: '#f5222d', marginLeft: 8 }}>
                                <RiseOutlined /> +{stats.lastYear.yoyRate.electricity.toFixed(2)}%
                              </span>
                            ) : (
                              <span style={{ color: '#52c41a', marginLeft: 8 }}>
                                <FallOutlined /> {stats.lastYear.yoyRate.electricity.toFixed(2)}%
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </Card>
                  </Col>
                  <Col span={6}>
                    <Card>
                      <Statistic
                        title="用水量"
                        value={stats.current.water}
                        suffix="m³"
                        valueStyle={{ color: '#1890ff' }}
                      />
                      <div style={{ marginTop: 12 }}>
                        {stats.lastMonth.momRate.water !== undefined && (
                          <div>
                            环比:
                            {stats.lastMonth.momRate.water > 0 ? (
                              <span style={{ color: '#f5222d', marginLeft: 8 }}>
                                <RiseOutlined /> +{stats.lastMonth.momRate.water.toFixed(2)}%
                              </span>
                            ) : (
                              <span style={{ color: '#52c41a', marginLeft: 8 }}>
                                <FallOutlined /> {stats.lastMonth.momRate.water.toFixed(2)}%
                              </span>
                            )}
                          </div>
                        )}
                        {stats.lastYear.yoyRate.water !== undefined && (
                          <div style={{ marginTop: 4 }}>
                            同比:
                            {stats.lastYear.yoyRate.water > 0 ? (
                              <span style={{ color: '#f5222d', marginLeft: 8 }}>
                                <RiseOutlined /> +{stats.lastYear.yoyRate.water.toFixed(2)}%
                              </span>
                            ) : (
                              <span style={{ color: '#52c41a', marginLeft: 8 }}>
                                <FallOutlined /> {stats.lastYear.yoyRate.water.toFixed(2)}%
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </Card>
                  </Col>
                  <Col span={6}>
                    <Card>
                      <Statistic
                        title="用气量"
                        value={stats.current.gas}
                        suffix="m³"
                        valueStyle={{ color: '#52c41a' }}
                      />
                      <div style={{ marginTop: 12 }}>
                        {stats.lastMonth.momRate.gas !== undefined && (
                          <div>
                            环比:
                            {stats.lastMonth.momRate.gas > 0 ? (
                              <span style={{ color: '#f5222d', marginLeft: 8 }}>
                                <RiseOutlined /> +{stats.lastMonth.momRate.gas.toFixed(2)}%
                              </span>
                            ) : (
                              <span style={{ color: '#52c41a', marginLeft: 8 }}>
                                <FallOutlined /> {stats.lastMonth.momRate.gas.toFixed(2)}%
                              </span>
                            )}
                          </div>
                        )}
                        {stats.lastYear.yoyRate.gas !== undefined && (
                          <div style={{ marginTop: 4 }}>
                            同比:
                            {stats.lastYear.yoyRate.gas > 0 ? (
                              <span style={{ color: '#f5222d', marginLeft: 8 }}>
                                <RiseOutlined /> +{stats.lastYear.yoyRate.gas.toFixed(2)}%
                              </span>
                            ) : (
                              <span style={{ color: '#52c41a', marginLeft: 8 }}>
                                <FallOutlined /> {stats.lastYear.yoyRate.gas.toFixed(2)}%
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </Card>
                  </Col>
                  <Col span={6}>
                    <Card>
                      <Statistic
                        title="本期总费用"
                        value={stats.current.totalAmount}
                        precision={2}
                        prefix="¥"
                        valueStyle={{ color: '#f5222d' }}
                      />
                      <div style={{ marginTop: 12 }}>
                        {stats.lastMonth.momRate.totalAmount !== undefined && (
                          <div>
                            费用环比:
                            {stats.lastMonth.momRate.totalAmount > 0 ? (
                              <span style={{ color: '#f5222d', marginLeft: 8 }}>
                                <RiseOutlined /> +{stats.lastMonth.momRate.totalAmount.toFixed(2)}%
                              </span>
                            ) : (
                              <span style={{ color: '#52c41a', marginLeft: 8 }}>
                                <FallOutlined /> {stats.lastMonth.momRate.totalAmount.toFixed(2)}%
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </Card>
                  </Col>
                </Row>
              </Card>

              <Alert
                message={`告警状态: 待处理 ${stats.alerts.pending} 个，排查中 ${stats.alerts.investigating} 个`}
                type={stats.alerts.pending > 0 ? 'warning' : 'success'}
                showIcon
                action={
                  <Button size="small" type={stats.alerts.pending > 0 ? 'primary' : 'default'}>
                    查看告警
                  </Button>
                }
              />
            </div>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        <ThunderboltOutlined style={{ marginRight: 8 }} />
        能耗管理
      </Title>

      {stats && (
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col span={6}>
            <Card>
              <Statistic
                title="本期用电量"
                value={stats.current.electricity}
                suffix="kWh"
                valueStyle={{ color: '#fa8c16' }}
              />
              <div style={{ fontSize: 12, color: '#999', marginTop: 8 }}>
                环比变化: {stats.lastMonth.momRate.electricity || 0}%
              </div>
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="本期用水量"
                value={stats.current.water}
                suffix="m³"
                valueStyle={{ color: '#1890ff' }}
              />
              <div style={{ fontSize: 12, color: '#999', marginTop: 8 }}>
                环比变化: {stats.lastMonth.momRate.water || 0}%
              </div>
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="待处理告警"
                value={stats.alerts.pending}
                valueStyle={{ color: '#f5222d' }}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="排查中"
                value={stats.alerts.investigating}
                valueStyle={{ color: '#fa8c16' }}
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
        title="新增表具"
        open={meterModalVisible}
        onCancel={() => setMeterModalVisible(false)}
        footer={null}
        width={700}
      >
        <Form
          form={meterForm}
          layout="vertical"
          onFinish={handleMeterSubmit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="meterNo"
                label="表具编号"
                rules={[{ required: true, message: '请输入表具编号' }]}
              >
                <Input placeholder="请输入表具编号" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="meterType"
                label="表具类型"
                rules={[{ required: true, message: '请选择表具类型' }]}
                initialValue="electricity"
              >
                <Select placeholder="请选择表具类型">
                  {Object.entries(meterTypeNames).map(([key, name]) => (
                    <Option key={key} value={key}>{name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="unitId"
                label="关联单元"
                rules={[{ required: true, message: '请选择关联单元' }]}
              >
                <Select placeholder="请选择关联单元">
                  {units.map((u) => (
                    <Option key={u.id} value={u.id}>
                      {u.unitNumber}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="tenantId"
                label="关联租户"
              >
                <Select placeholder="请选择关联租户" allowClear>
                  {tenants.map((t) => (
                    <Option key={t.id} value={t.id}>{t.companyName}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="initialReading"
                label="初始读数"
                initialValue={0}
              >
                <InputNumber placeholder="初始读数" style={{ width: '100%' }} min={0} precision={4} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="multiplier"
                label="倍率"
                initialValue={1}
              >
                <InputNumber placeholder="倍率" style={{ width: '100%' }} min={0} precision={4} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="unit"
                label="计量单位"
                initialValue="kWh"
              >
                <Select>
                  <Option value="kWh">kWh (度)</Option>
                  <Option value="m³">m³ (立方米)</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="rateType"
                label="计费方式"
                initialValue="flat"
              >
                <Select>
                  <Option value="flat">单一单价</Option>
                  <Option value="tiered">阶梯计价</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="flatRate"
                label="单价(元/单位)"
              >
                <InputNumber placeholder="请输入单价" style={{ width: '100%' }} min={0} precision={4} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="location"
            label="安装位置"
          >
            <Input placeholder="请输入安装位置" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="installDate"
                label="安装日期"
              >
                <DatePicker style={{ width: '100%' }} placeholder="请选择安装日期" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="status"
                label="状态"
                initialValue="active"
              >
                <Select>
                  {Object.entries(meterStatusNames).map(([key, name]) => (
                    <Option key={key} value={key}>{name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setMeterModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="新增抄表"
        open={readingModalVisible}
        onCancel={() => setReadingModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={readingForm}
          layout="vertical"
          onFinish={handleReadingSubmit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="meterId"
                label="选择表具"
                rules={[{ required: true, message: '请选择表具' }]}
              >
                <Select placeholder="请选择表具">
                  {meters.filter(m => m.status === 'active').map((m) => (
                    <Option key={m.id} value={m.id}>
                      {m.meterNo} - {meterTypeNames[m.meterType]}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="readingDate"
                label="抄表日期"
                rules={[{ required: true, message: '请选择抄表日期' }]}
                initialValue={dayjs()}
              >
                <DatePicker style={{ width: '100%' }} placeholder="请选择抄表日期" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="billPeriod"
                label="账期"
              >
                <Input placeholder="例如：2024-01" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="readingType"
                label="抄表类型"
                initialValue="regular"
              >
                <Select>
                  <Option value="regular">常规抄表</Option>
                  <Option value="manual">人工抄表</Option>
                  <Option value="estimated">预估抄表</Option>
                  <Option value="final">结算抄表</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="currentReading"
            label="当前读数"
            rules={[{ required: true, message: '请输入当前读数' }]}
          >
            <InputNumber placeholder="请输入当前读数" style={{ width: '100%' }} min={0} precision={4} />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setReadingModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="告警详情"
        open={alertDetailVisible}
        onCancel={() => setAlertDetailVisible(false)}
        footer={null}
        width={700}
      >
        {currentAlert && (
          <div>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="告警编号">{currentAlert.alertNo}</Descriptions.Item>
              <Descriptions.Item label="告警类型">
                <Tag>{alertTypeNames[currentAlert.alertType]}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="告警级别">
                <Tag color={alertLevelColors[currentAlert.alertLevel]}>
                  {alertLevelNames[currentAlert.alertLevel]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={alertStatusColors[currentAlert.status]}>
                  {alertStatusNames[currentAlert.status]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="表具编号" span={2}>
                {currentAlert.meter?.meterNo}
              </Descriptions.Item>
              <Descriptions.Item label="本期用量" span={2}>
                {currentAlert.currentUsage}
              </Descriptions.Item>
              {currentAlert.previousUsage && (
                <Descriptions.Item label="上期用量" span={2}>
                  {currentAlert.previousUsage}
                </Descriptions.Item>
              )}
              {currentAlert.changeRate !== undefined && (
                <Descriptions.Item label="变化率" span={2}>
                  {currentAlert.changeRate > 0 ? (
                    <span style={{ color: '#f5222d' }}>+{currentAlert.changeRate.toFixed(2)}%</span>
                  ) : (
                    <span style={{ color: '#52c41a' }}>{currentAlert.changeRate.toFixed(2)}%</span>
                  )}
                </Descriptions.Item>
              )}
              <Descriptions.Item label="告警消息" span={2}>
                {currentAlert.alertMessage}
              </Descriptions.Item>
              <Descriptions.Item label="创建时间" span={2}>
                {currentAlert.createdAt}
              </Descriptions.Item>
            </Descriptions>

            {isProperty && currentAlert.status === 'pending' && (
              <div style={{ marginTop: 16, textAlign: 'right' }}>
                <Button
                  type="primary"
                  icon={<ToolOutlined />}
                  onClick={() => {
                    handleCreateWorkOrder(currentAlert);
                    setAlertDetailVisible(false);
                  }}
                >
                  生成排查工单
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default EnergyPage;
