import React, { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  Tag,
  Typography,
  Empty,
  Spin,
  Alert
} from 'antd';
import {
  BuildingOutlined,
  HomeOutlined,
  DollarOutlined,
  ToolOutlined,
  RiseOutlined,
  WarningOutlined
} from '@ant-design/icons';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';
import { dashboardApi } from '@/services/api';
import { DashboardStats, RentTrendItem, BuildingOccupancy, UnitStatusDistribution, LeaseContract, Bill } from '@/types';

const { Title, Text } = Typography;

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const statusColors: Record<string, string> = {
  'vacant': 'success',
  'occupied': 'processing',
  'reserved': 'warning',
  'maintenance': 'error'
};

const statusNames: Record<string, string> = {
  'vacant': '空置',
  'occupied': '已出租',
  'reserved': '预留',
  'maintenance': '维护中'
};

const DashboardPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [rentTrend, setRentTrend] = useState<RentTrendItem[]>([]);
  const [buildingOccupancy, setBuildingOccupancy] = useState<BuildingOccupancy[]>([]);
  const [unitStatusDistribution, setUnitStatusDistribution] = useState<UnitStatusDistribution[]>([]);
  const [expiryAlerts, setExpiryAlerts] = useState<{
    expiringContracts: LeaseContract[];
    overdueBills: Bill[];
  }>({ expiringContracts: [], overdueBills: [] });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, trendRes, occupancyRes, statusRes, alertsRes] = await Promise.all([
        dashboardApi.getStats(),
        dashboardApi.getRentTrend({ months: 6 }),
        dashboardApi.getBuildingOccupancy(),
        dashboardApi.getUnitStatusDistribution(),
        dashboardApi.getExpiryAlerts()
      ]);

      setStats(statsRes);
      setRentTrend(trendRes.data);
      setBuildingOccupancy(occupancyRes.data);
      setUnitStatusDistribution(statusRes.data);
      setExpiryAlerts(alertsRes);
    } catch (error) {
      console.error('获取仪表盘数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const statsCards = stats ? [
    {
      title: '资产总数',
      value: stats.assets.totalBuildings,
      suffix: '栋',
      icon: <BuildingOutlined style={{ fontSize: 32, color: '#1890ff' }} />,
      color: '#1890ff'
    },
    {
      title: '总单元数',
      value: stats.assets.totalUnits,
      suffix: '个',
      icon: <HomeOutlined style={{ fontSize: 32, color: '#52c41a' }} />,
      color: '#52c41a'
    },
    {
      title: '空置率',
      value: stats.assets.vacancyRate,
      suffix: '%',
      icon: <WarningOutlined style={{ fontSize: 32, color: '#faad14' }} />,
      color: '#faad14'
    },
    {
      title: '本月实收',
      value: stats.finance.currentMonthPayments,
      prefix: '¥',
      icon: <DollarOutlined style={{ fontSize: 32, color: '#722ed1' }} />,
      color: '#722ed1'
    },
    {
      title: '待处理工单',
      value: stats.workOrders.pending,
      suffix: '个',
      icon: <ToolOutlined style={{ fontSize: 32, color: '#eb2f96' }} />,
      color: '#eb2f96'
    },
    {
      title: '欠款总额',
      value: stats.finance.totalArrears,
      prefix: '¥',
      icon: <RiseOutlined style={{ fontSize: 32, color: '#ff4d4f' }} />,
      color: '#ff4d4f'
    }
  ] : [];

  const contractColumns = [
    {
      title: '合同编号',
      dataIndex: 'contractNo',
      key: 'contractNo'
    },
    {
      title: '租户',
      dataIndex: ['tenant', 'companyName'],
      key: 'tenant'
    },
    {
      title: '单元',
      key: 'unit',
      render: (_: any, record: LeaseContract) => (
        record.unit ? `${record.unit.unitBuilding?.name || ''} ${record.unit.floor?.floorName || ''} ${record.unit.unitNumber}` : '-'
      )
    },
    {
      title: '结束日期',
      dataIndex: 'endDate',
      key: 'endDate'
    }
  ];

  const billColumns = [
    {
      title: '账单编号',
      dataIndex: 'billNo',
      key: 'billNo'
    },
    {
      title: '租户',
      dataIndex: ['billTenant', 'companyName'],
      key: 'tenant'
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      render: (v: number) => `¥${v?.toLocaleString() || 0}`
    },
    {
      title: '到期日期',
      dataIndex: 'dueDate',
      key: 'dueDate'
    }
  ];

  const occupancyColumns = [
    {
      title: '楼盘名称',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: '总单元数',
      dataIndex: 'totalUnits',
      key: 'totalUnits'
    },
    {
      title: '已出租',
      dataIndex: 'occupiedUnits',
      key: 'occupiedUnits'
    },
    {
      title: '空置',
      dataIndex: 'vacantUnits',
      key: 'vacantUnits'
    },
    {
      title: '出租率',
      dataIndex: 'occupancyRate',
      key: 'occupancyRate',
      render: (v: number) => (
        <Tag color={v >= 80 ? 'success' : v >= 60 ? 'warning' : 'error'}>
          {v}%
        </Tag>
      )
    }
  ];

  if (loading && !stats) {
    return (
      <div style={{ textAlign: 'center', padding: 50 }}>
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <Title level={3} style={{ margin: 0 }}>仪表盘</Title>
        <Text type="secondary">欢迎使用商业地产管理系统</Text>
      </div>

      {/* 到期提醒 */}
      {(expiryAlerts.expiringContracts.length > 0 || expiryAlerts.overdueBills.length > 0) && (
        <Alert
          message="提醒"
          description={
            <>
              {expiryAlerts.expiringContracts.length > 0 && (
                <div>
                  <Tag color="warning">{expiryAlerts.expiringContracts.length}个</Tag> 合同即将到期
                </div>
              )}
              {expiryAlerts.overdueBills.length > 0 && (
                <div>
                  <Tag color="error">{expiryAlerts.overdueBills.length}个</Tag> 账单已逾期
                </div>
              )}
            </>
          }
          type="warning"
          showIcon
          style={{ marginBottom: 24 }}
        />
      )}

      {/* 统计卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {statsCards.map((card, index) => (
          <Col xs={24} sm={12} md={8} lg={6} xl={4} key={index}>
            <Card hoverable>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ marginRight: 16 }}>{card.icon}</div>
                <Statistic
                  title={card.title}
                  value={card.value}
                  prefix={card.prefix}
                  suffix={card.suffix}
                  valueStyle={{ color: card.color }}
                />
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* 图表区域 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={14}>
          <Card title="租金收入趋势">
            <div className="chart-container">
              <ResponsiveContainer>
                <LineChart data={rentTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value: number) => `¥${value?.toLocaleString() || 0}`} />
                  <Legend />
                  <Line type="monotone" dataKey="billAmount" stroke="#1890ff" name="账单金额" strokeWidth={2} />
                  <Line type="monotone" dataKey="paymentAmount" stroke="#52c41a" name="实收金额" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card title="单元状态分布">
            <div className="chart-container">
              {unitStatusDistribution.length > 0 ? (
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={unitStatusDistribution}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {unitStatusDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <Empty description="暂无数据" />
              )}
            </div>
          </Card>
        </Col>
      </Row>

      {/* 楼盘出租情况 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} lg={12}>
          <Card title="楼盘出租情况">
            <Table
              columns={occupancyColumns}
              dataSource={buildingOccupancy}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="楼盘出租率对比">
            <div className="chart-container">
              <ResponsiveContainer>
                <BarChart data={buildingOccupancy}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip formatter={(value: number) => `${value}%`} />
                  <Bar dataKey="occupancyRate" fill="#1890ff" name="出租率" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

      {/* 到期合同和逾期账单 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="即将到期的合同">
            {expiryAlerts.expiringContracts.length > 0 ? (
              <Table
                columns={contractColumns}
                dataSource={expiryAlerts.expiringContracts}
                rowKey="id"
                pagination={false}
                size="small"
              />
            ) : (
              <Empty description="暂无即将到期的合同" />
            )}
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title="逾期账单">
            {expiryAlerts.overdueBills.length > 0 ? (
              <Table
                columns={billColumns}
                dataSource={expiryAlerts.overdueBills}
                rowKey="id"
                pagination={false}
                size="small"
              />
            ) : (
              <Empty description="暂无逾期账单" />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;
