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
  DatePicker,
  Modal,
  message,
  Space,
  Popconfirm,
  Tag,
  Typography,
  Row,
  Col,
  Statistic,
  Descriptions,
  Divider
} from 'antd';
import { PlusOutlined, SearchOutlined, DollarOutlined, FileTextOutlined, UndoOutlined, EyeOutlined, RollbackOutlined } from '@ant-design/icons';
import { financeApi, leaseApi } from '@/services/api';
import { Payment, Invoice, Bill, Tenant, LeaseContract } from '@/types';
import { useAuthStore } from '@/store';
import dayjs from 'dayjs';

const { Title } = Typography;
const { Option } = Select;
const { TextArea } = Input;
const { RangePicker } = DatePicker;

const billTypeNames: Record<string, string> = {
  'rent': '租金',
  'property_fee': '物业费',
  'other': '其他'
};

const billStatusNames: Record<string, string> = {
  'unpaid': '未付',
  'partial_paid': '部分支付',
  'paid': '已支付',
  'overdue': '逾期'
};

const billStatusColors: Record<string, string> = {
  'unpaid': 'error',
  'partial_paid': 'warning',
  'paid': 'success',
  'overdue': 'error'
};

const paymentMethodNames: Record<string, string> = {
  'bank_transfer': '银行转账',
  'cash': '现金',
  'alipay': '支付宝',
  'wechat': '微信'
};

const invoiceTypeNames: Record<string, string> = {
  'special': '专票',
  'normal': '普票'
};

const FinancePage: React.FC = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('payments');
  const [loading, setLoading] = useState(false);

  // 收款状态
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentPagination, setPaymentPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentForm] = Form.useForm();
  const [paymentTenantId, setPaymentTenantId] = useState<number | undefined>();
  const [paymentDateRange, setPaymentDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
  const [unpaidBills, setUnpaidBills] = useState<Bill[]>([]);
  const [allTenants, setAllTenants] = useState<Tenant[]>([]);

  // 发票状态
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [invoicePagination, setInvoicePagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [invoiceModalVisible, setInvoiceModalVisible] = useState(false);
  const [invoiceForm] = Form.useForm();
  const [invoiceTenantId, setInvoiceTenantId] = useState<number | undefined>();
  const [paidPayments, setPaidPayments] = useState<Payment[]>([]);

  // 账单状态
  const [bills, setBills] = useState<Bill[]>([]);
  const [billPagination, setBillPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [billTenantId, setBillTenantId] = useState<number | undefined>();
  const [billStatus, setBillStatus] = useState<string | undefined>();
  const [billModalVisible, setBillModalVisible] = useState(false);
  const [billForm] = Form.useForm();

  // 统计状态
  const [stats, setStats] = useState<any>(null);

  const isFinance = user?.role === 'admin' || user?.role === 'finance';

  // 获取所有租户
  useEffect(() => {
    fetchAllTenants();
  }, []);

  const fetchAllTenants = async () => {
    try {
      const res = await leaseApi.getAllTenants();
      setAllTenants(res.data);
    } catch (error) {
      console.error('获取租户列表失败:', error);
    }
  };

  // 获取未支付账单
  const fetchUnpaidBills = async () => {
    try {
      const res = await leaseApi.getBills({ 
        status: 'unpaid',
        pageSize: 100
      });
      setUnpaidBills(res.data);
    } catch (error) {
      console.error('获取未支付账单失败:', error);
    }
  };

  // 获取已付款记录
  const fetchPaidPayments = async () => {
    try {
      const res = await financeApi.getPayments({ pageSize: 100 });
      setPaidPayments(res.data);
    } catch (error) {
      console.error('获取付款记录失败:', error);
    }
  };

  // 获取收款列表
  const fetchPayments = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (paymentTenantId) {
        params.tenantId = paymentTenantId;
      }
      if (paymentDateRange) {
        params.startDate = paymentDateRange[0].format('YYYY-MM-DD');
        params.endDate = paymentDateRange[1].format('YYYY-MM-DD');
      }

      const res = await financeApi.getPayments(params);
      setPayments(res.data);
      setPaymentPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取收款列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 获取发票列表
  const fetchInvoices = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (invoiceTenantId) {
        params.tenantId = invoiceTenantId;
      }

      const res = await financeApi.getInvoices(params);
      setInvoices(res.data);
      setInvoicePagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取发票列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 获取财务统计
  const fetchStats = async () => {
    try {
      const res = await financeApi.getStats();
      setStats(res);
    } catch (error) {
      console.error('获取财务统计失败:', error);
    }
  };

  // 获取账单列表
  const fetchBills = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (billTenantId) {
        params.tenantId = billTenantId;
      }
      if (billStatus) {
        params.status = billStatus;
      }

      const res = await leaseApi.getBills(params);
      setBills(res.data);
      setBillPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取账单列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 标签页切换
  useEffect(() => {
    if (activeTab === 'payments') {
      fetchPayments();
    } else if (activeTab === 'invoices') {
      fetchInvoices();
    } else if (activeTab === 'bills') {
      fetchBills();
    } else if (activeTab === 'stats') {
      fetchStats();
    }
  }, [activeTab]);

  // 收款表格列
  const paymentColumns = [
    {
      title: '收款编号',
      dataIndex: 'paymentNo',
      key: 'paymentNo'
    },
    {
      title: '租户',
      dataIndex: ['paymentTenant', 'companyName'],
      key: 'tenant'
    },
    {
      title: '金额(元)',
      dataIndex: 'amount',
      key: 'amount',
      render: (v: number) => v?.toLocaleString() || 0
    },
    {
      title: '付款日期',
      dataIndex: 'paymentDate',
      key: 'paymentDate'
    },
    {
      title: '付款方式',
      dataIndex: 'paymentMethod',
      key: 'paymentMethod',
      render: (v: string) => paymentMethodNames[v] || v
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: number) => (
        <Tag color={status === 1 ? 'success' : 'default'}>
          {status === 1 ? '有效' : '已撤销'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Payment) => (
        <Space size="small">
          {record.status === 1 && isFinance && (
            <Popconfirm
              title="确定要撤销这笔收款吗？"
              onConfirm={() => handleCancelPayment(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" danger icon={<RollbackOutlined />}>
                撤销
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ];

  // 发票表格列
  const invoiceColumns = [
    {
      title: '发票号码',
      dataIndex: 'invoiceNo',
      key: 'invoiceNo'
    },
    {
      title: '发票抬头',
      dataIndex: 'invoiceTitle',
      key: 'invoiceTitle'
    },
    {
      title: '租户',
      dataIndex: ['invoiceTenant', 'companyName'],
      key: 'tenant'
    },
    {
      title: '金额(元)',
      dataIndex: 'invoiceAmount',
      key: 'invoiceAmount',
      render: (v: number) => v?.toLocaleString() || 0
    },
    {
      title: '税额(元)',
      dataIndex: 'taxAmount',
      key: 'taxAmount',
      render: (v: number) => v?.toLocaleString() || 0
    },
    {
      title: '开票日期',
      dataIndex: 'invoiceDate',
      key: 'invoiceDate'
    },
    {
      title: '类型',
      dataIndex: 'invoiceType',
      key: 'invoiceType',
      render: (v: string) => (
        <Tag color={v === 'special' ? 'blue' : 'green'}>
          {invoiceTypeNames[v]}
        </Tag>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: number) => (
        <Tag color={status === 1 ? 'success' : 'default'}>
          {status === 1 ? '有效' : '已作废'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Invoice) => (
        <Space size="small">
          {record.status === 1 && isFinance && (
            <Popconfirm
              title="确定要作废这张发票吗？"
              onConfirm={() => handleVoidInvoice(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" danger icon={<RollbackOutlined />}>
                作废
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ];

  // 收款操作
  const handleAddPayment = () => {
    paymentForm.resetFields();
    fetchUnpaidBills();
    setPaymentModalVisible(true);
  };

  const handleCancelPayment = async (id: number) => {
    try {
      await financeApi.cancelPayment(id);
      message.success('撤销成功');
      fetchPayments();
    } catch (error) {
      console.error('撤销收款失败:', error);
    }
  };

  const handlePaymentSubmit = async (values: any) => {
    try {
      const data = {
        ...values,
        paymentDate: values.paymentDate.format('YYYY-MM-DD')
      };

      await financeApi.createPayment(data);
      message.success('收款成功');
      setPaymentModalVisible(false);
      fetchPayments();
    } catch (error) {
      console.error('收款失败:', error);
    }
  };

  // 发票操作
  const handleAddInvoice = () => {
    invoiceForm.resetFields();
    fetchPaidPayments();
    setInvoiceModalVisible(true);
  };

  const handleVoidInvoice = async (id: number) => {
    try {
      await financeApi.voidInvoice(id);
      message.success('作废成功');
      fetchInvoices();
    } catch (error) {
      console.error('作废发票失败:', error);
    }
  };

  const handleInvoiceSubmit = async (values: any) => {
    try {
      const data = {
        ...values,
        invoiceDate: values.invoiceDate.format('YYYY-MM-DD')
      };

      await financeApi.createInvoice(data);
      message.success('开票成功');
      setInvoiceModalVisible(false);
      fetchInvoices();
    } catch (error) {
      console.error('开票失败:', error);
    }
  };

  // 账单表格列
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
      title: '账单类型',
      dataIndex: 'billType',
      key: 'billType',
      render: (type: string) => (
        <Tag color={type === 'rent' ? 'blue' : type === 'property_fee' ? 'green' : 'default'}>
          {billTypeNames[type]}
        </Tag>
      )
    },
    {
      title: '账单周期',
      dataIndex: 'billPeriod',
      key: 'billPeriod'
    },
    {
      title: '金额(元)',
      dataIndex: 'amount',
      key: 'amount',
      render: (v: number) => v?.toLocaleString() || 0
    },
    {
      title: '已付(元)',
      dataIndex: 'paidAmount',
      key: 'paidAmount',
      render: (v: number) => v?.toLocaleString() || 0
    },
    {
      title: '未付(元)',
      dataIndex: 'unpaidAmount',
      key: 'unpaidAmount',
      render: (v: number) => v?.toLocaleString() || 0
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={billStatusColors[status]}>
          {billStatusNames[status]}
        </Tag>
      )
    },
    {
      title: '到期日期',
      dataIndex: 'dueDate',
      key: 'dueDate'
    }
  ];

  // 账单操作
  const handleAddBill = () => {
    billForm.resetFields();
    setBillModalVisible(true);
  };

  const handleBillSubmit = async (values: any) => {
    try {
      const data = {
        ...values,
        billDate: values.billDate.format('YYYY-MM-DD'),
        dueDate: values.dueDate.format('YYYY-MM-DD')
      };

      await leaseApi.createBill(data);
      message.success('账单创建成功');
      setBillModalVisible(false);
      fetchBills();
    } catch (error) {
      console.error('创建账单失败:', error);
      message.error('创建账单失败');
    }
  };

  const tabItems = [
    {
      key: 'payments',
      label: '收款管理',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择租户"
                allowClear
                value={paymentTenantId}
                onChange={(value) => setPaymentTenantId(value)}
                style={{ width: 200, marginRight: 8 }}
              >
                {allTenants.map((tenant) => (
                  <Option key={tenant.id} value={tenant.id}>
                    {tenant.companyName}
                  </Option>
                ))}
              </Select>
              <RangePicker
                value={paymentDateRange}
                onChange={(dates) => setPaymentDateRange(dates as [dayjs.Dayjs, dayjs.Dayjs] || null)}
                placeholder={['开始日期', '结束日期']}
                style={{ marginRight: 8 }}
              />
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchPayments()}>
                查询
              </Button>
            </Col>
            <Col>
              {isFinance && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddPayment}>
                  新增收款
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={paymentColumns}
            dataSource={payments}
            rowKey="id"
            loading={loading}
            pagination={{
              ...paymentPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchPayments(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'invoices',
      label: '发票管理',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择租户"
                allowClear
                value={invoiceTenantId}
                onChange={(value) => setInvoiceTenantId(value)}
                style={{ width: 200, marginRight: 8 }}
              >
                {allTenants.map((tenant) => (
                  <Option key={tenant.id} value={tenant.id}>
                    {tenant.companyName}
                  </Option>
                ))}
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchInvoices()}>
                查询
              </Button>
            </Col>
            <Col>
              {isFinance && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddInvoice}>
                  开具发票
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={invoiceColumns}
            dataSource={invoices}
            rowKey="id"
            loading={loading}
            pagination={{
              ...invoicePagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchInvoices(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'bills',
      label: '账单管理',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择租户"
                allowClear
                value={billTenantId}
                onChange={(value) => setBillTenantId(value)}
                style={{ width: 200, marginRight: 8 }}
              >
                {allTenants.map((tenant) => (
                  <Option key={tenant.id} value={tenant.id}>
                    {tenant.companyName}
                  </Option>
                ))}
              </Select>
              <Select
                placeholder="选择状态"
                allowClear
                value={billStatus}
                onChange={(value) => setBillStatus(value)}
                style={{ width: 150, marginRight: 8 }}
              >
                {Object.entries(billStatusNames).map(([key, name]) => (
                  <Option key={key} value={key}>
                    {name}
                  </Option>
                ))}
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchBills()}>
                查询
              </Button>
            </Col>
            <Col>
              {isFinance && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddBill}>
                  手动生成账单
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={billColumns}
            dataSource={bills}
            rowKey="id"
            loading={loading}
            pagination={{
              ...billPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchBills(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'stats',
      label: '财务统计',
      children: (
        <div>
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            <Col xs={24} sm={12} md={8}>
              <Card>
                <Statistic
                  title="总收入"
                  value={stats?.totalIncome || 0}
                  prefix={<DollarOutlined />}
                  prefixCls="ant-statistic-content-prefix"
                  valueStyle={{ color: '#3f8600' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Card>
                <Statistic
                  title="逾期账单数"
                  value={stats?.overdueBills?.find((b: any) => b.status === 'overdue')?.count || 0}
                  valueStyle={{ color: '#cf1322' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Card>
                <Statistic
                  title="未付款金额"
                  value={stats?.tenantArrears?.reduce((sum: number, item: any) => sum + (item.arrears || 0), 0) || 0}
                  valueStyle={{ color: '#faad14' }}
                />
              </Card>
            </Col>
          </Row>

          {stats?.monthlyStats && stats.monthlyStats.length > 0 && (
            <Card title="月度收入统计">
              <Table
                columns={[
                  {
                    title: '月份',
                    key: 'month',
                    render: (_: any, record: any) => `${record.year}年${record.month}月`
                  },
                  {
                    title: '收入金额(元)',
                    dataIndex: 'total',
                    key: 'total',
                    render: (v: number) => v?.toLocaleString() || 0
                  }
                ]}
                dataSource={stats.monthlyStats}
                rowKey={(record: any) => `${record.year}-${record.month}`}
                pagination={false}
              />
            </Card>
          )}

          {stats?.tenantArrears && stats.tenantArrears.length > 0 && (
            <Card title="租户欠款统计" style={{ marginTop: 16 }}>
              <Table
                columns={[
                  {
                    title: '租户',
                    dataIndex: ['billTenant', 'companyName'],
                    key: 'tenant'
                  },
                  {
                    title: '欠款金额(元)',
                    dataIndex: 'arrears',
                    key: 'arrears',
                    render: (v: number) => (
                      <span style={{ color: '#cf1322', fontWeight: 'bold' }}>
                        {v?.toLocaleString() || 0}
                      </span>
                    )
                  }
                ]}
                dataSource={stats.tenantArrears}
                rowKey="tenantId"
                pagination={false}
              />
            </Card>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <Title level={3} style={{ margin: 0 }}>财务管理</Title>
      </div>

      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
        />
      </Card>

      {/* 收款模态框 */}
      <Modal
        title="新增收款"
        open={paymentModalVisible}
        onCancel={() => setPaymentModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={paymentForm}
          layout="vertical"
          onFinish={handlePaymentSubmit}
        >
          <Form.Item
            name="billId"
            label="账单"
            rules={[{ required: true, message: '请选择账单' }]}
          >
            <Select placeholder="请选择账单">
              {unpaidBills.map((bill) => (
                <Option key={bill.id} value={bill.id}>
                  {bill.billNo} - {bill.billTenant?.companyName} - 金额: ¥{bill.amount?.toLocaleString()}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="amount"
                label="收款金额(元)"
                rules={[{ required: true, message: '请输入收款金额' }]}
              >
                <InputNumber min={0} placeholder="请输入收款金额" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="paymentDate"
                label="付款日期"
                rules={[{ required: true, message: '请选择付款日期' }]}
              >
                <DatePicker style={{ width: '100%' }} placeholder="请选择付款日期" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="paymentMethod"
            label="付款方式"
          >
            <Select placeholder="请选择付款方式">
              {Object.entries(paymentMethodNames).map(([key, name]) => (
                <Option key={key} value={key}>
                  {name}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="transactionNo"
            label="交易流水号"
          >
            <Input placeholder="请输入交易流水号" />
          </Form.Item>
          <Form.Item
            name="remark"
            label="备注"
          >
            <TextArea rows={3} placeholder="请输入备注" />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setPaymentModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 发票模态框 */}
      <Modal
        title="开具发票"
        open={invoiceModalVisible}
        onCancel={() => setInvoiceModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={invoiceForm}
          layout="vertical"
          onFinish={handleInvoiceSubmit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="paymentId"
                label="收款记录"
              >
                <Select placeholder="请选择收款记录（可选）">
                  {paidPayments.map((payment) => (
                    <Option key={payment.id} value={payment.id}>
                      {payment.paymentNo} - {payment.paymentTenant?.companyName} - 金额: ¥{payment.amount?.toLocaleString()}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="invoiceType"
                label="发票类型"
              >
                <Select placeholder="请选择发票类型">
                  {Object.entries(invoiceTypeNames).map(([key, name]) => (
                    <Option key={key} value={key}>
                      {name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="invoiceTitle"
            label="发票抬头"
            rules={[{ required: true, message: '请输入发票抬头' }]}
          >
            <Input placeholder="请输入发票抬头" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="invoiceAmount"
                label="发票金额(元)"
                rules={[{ required: true, message: '请输入发票金额' }]}
              >
                <InputNumber min={0} placeholder="请输入发票金额" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="taxAmount"
                label="税额(元)"
              >
                <InputNumber min={0} placeholder="请输入税额" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="invoiceDate"
                label="开票日期"
                rules={[{ required: true, message: '请选择开票日期' }]}
              >
                <DatePicker style={{ width: '100%' }} placeholder="请选择开票日期" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="taxNo"
                label="税号"
              >
                <Input placeholder="请输入税号" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="addressPhone"
                label="地址电话"
              >
                <Input placeholder="请输入地址电话" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="bankAccount"
                label="开户行及账号"
              >
                <Input placeholder="请输入开户行及账号" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="remark"
            label="备注"
          >
            <TextArea rows={3} placeholder="请输入备注" />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setInvoiceModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 创建账单模态框 */}
      <Modal
        title="手动生成账单"
        open={billModalVisible}
        onCancel={() => setBillModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={billForm}
          layout="vertical"
          onFinish={handleBillSubmit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="tenantId"
                label="租户"
                rules={[{ required: true, message: '请选择租户' }]}
              >
                <Select placeholder="请选择租户">
                  {allTenants.map((tenant) => (
                    <Option key={tenant.id} value={tenant.id}>
                      {tenant.companyName}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="billType"
                label="账单类型"
                rules={[{ required: true, message: '请选择账单类型' }]}
              >
                <Select placeholder="请选择账单类型">
                  {Object.entries(billTypeNames).map(([key, name]) => (
                    <Option key={key} value={key}>
                      {name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="billDate"
                label="账单日期"
                rules={[{ required: true, message: '请选择账单日期' }]}
              >
                <DatePicker style={{ width: '100%' }} placeholder="请选择账单日期" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="dueDate"
                label="到期日期"
                rules={[{ required: true, message: '请选择到期日期' }]}
              >
                <DatePicker style={{ width: '100%' }} placeholder="请选择到期日期" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="billPeriod"
                label="账单周期"
              >
                <Input placeholder="例如：2024-01" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="amount"
                label="账单金额(元)"
                rules={[{ required: true, message: '请输入账单金额' }]}
              >
                <InputNumber min={0} placeholder="请输入账单金额" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="description"
            label="备注"
          >
            <TextArea rows={3} placeholder="请输入备注" />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setBillModalVisible(false)} style={{ marginRight: 8 }}>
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

export default FinancePage;
