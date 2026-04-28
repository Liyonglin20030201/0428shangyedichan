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
  Descriptions,
  Divider
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, EyeOutlined, RedoOutlined, CloseOutlined } from '@ant-design/icons';
import { leaseApi, assetApi } from '@/services/api';
import { Tenant, LeaseContract, Bill, Unit, Building, Floor } from '@/types';
import { useAuthStore } from '@/store';
import dayjs from 'dayjs';

const { Title } = Typography;
const { Option } = Select;
const { TextArea } = Input;
const { RangePicker } = DatePicker;

const contractStatusColors: Record<string, string> = {
  'pending': 'default',
  'active': 'processing',
  'expired': 'default',
  'terminated': 'error',
  'renewed': 'success'
};

const contractStatusNames: Record<string, string> = {
  'pending': '待执行',
  'active': '生效中',
  'expired': '已到期',
  'terminated': '已解约',
  'renewed': '已续约'
};

const billStatusColors: Record<string, string> = {
  'unpaid': 'error',
  'partial_paid': 'warning',
  'paid': 'success',
  'overdue': 'error'
};

const billStatusNames: Record<string, string> = {
  'unpaid': '未付',
  'partial_paid': '部分支付',
  'paid': '已支付',
  'overdue': '逾期'
};

const LeasesPage: React.FC = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('tenants');
  const [loading, setLoading] = useState(false);

  // 租户状态
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [tenantPagination, setTenantPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [tenantModalVisible, setTenantModalVisible] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [tenantForm] = Form.useForm();
  const [tenantKeyword, setTenantKeyword] = useState('');

  // 合同状态
  const [contracts, setContracts] = useState<LeaseContract[]>([]);
  const [contractPagination, setContractPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [contractModalVisible, setContractModalVisible] = useState(false);
  const [editingContract, setEditingContract] = useState<LeaseContract | null>(null);
  const [contractForm] = Form.useForm();
  const [contractTenantId, setContractTenantId] = useState<number | undefined>();
  const [contractStatus, setContractStatus] = useState<string | undefined>();
  const [allTenants, setAllTenants] = useState<Tenant[]>([]);
  const [vacantUnits, setVacantUnits] = useState<(Unit & { unitBuilding?: Building; floor?: Floor })[]>([]);
  const [contractDetailVisible, setContractDetailVisible] = useState(false);
  const [viewingContract, setViewingContract] = useState<LeaseContract | null>(null);
  const [renewModalVisible, setRenewModalVisible] = useState(false);
  const [renewingContract, setRenewingContract] = useState<LeaseContract | null>(null);
  const [renewForm] = Form.useForm();

  // 账单状态
  const [bills, setBills] = useState<Bill[]>([]);
  const [billPagination, setBillPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [billTenantId, setBillTenantId] = useState<number | undefined>();
  const [billStatus, setBillStatus] = useState<string | undefined>();
  const [billPeriod, setBillPeriod] = useState<string | undefined>();

  const isProperty = user?.role === 'admin' || user?.role === 'property';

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

  // 获取空置单元
  const fetchVacantUnits = async () => {
    try {
      const res = await assetApi.getUnits({ status: 'vacant', pageSize: 100 });
      setVacantUnits(res.data);
    } catch (error) {
      console.error('获取空置单元失败:', error);
    }
  };

  // 获取租户列表
  const fetchTenants = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const res = await leaseApi.getTenants({ page, pageSize, keyword: tenantKeyword });
      setTenants(res.data);
      setTenantPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取租户列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 获取合同列表
  const fetchContracts = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const res = await leaseApi.getContracts({ 
        page, 
        pageSize, 
        tenantId: contractTenantId,
        status: contractStatus
      });
      setContracts(res.data);
      setContractPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取合同列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 获取账单列表
  const fetchBills = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const res = await leaseApi.getBills({ 
        page, 
        pageSize, 
        tenantId: billTenantId,
        status: billStatus,
        billPeriod: billPeriod
      });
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
    if (activeTab === 'tenants') {
      fetchTenants();
    } else if (activeTab === 'contracts') {
      fetchContracts();
      fetchVacantUnits();
    } else if (activeTab === 'bills') {
      fetchBills();
    }
  }, [activeTab]);

  // 租户表格列
  const tenantColumns = [
    {
      title: '公司名称',
      dataIndex: 'companyName',
      key: 'companyName'
    },
    {
      title: '联系人',
      dataIndex: 'contactPerson',
      key: 'contactPerson'
    },
    {
      title: '联系电话',
      dataIndex: 'phone',
      key: 'phone'
    },
    {
      title: '行业',
      dataIndex: 'industry',
      key: 'industry'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: number) => (
        <Tag color={status === 1 ? 'success' : 'default'}>
          {status === 1 ? '正常' : '禁用'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Tenant) => (
        <Space size="small">
          <Button 
            type="link" 
            icon={<EditOutlined />} 
            onClick={() => handleEditTenant(record)}
            disabled={!isProperty}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个租户吗？"
            onConfirm={() => handleDeleteTenant(record.id)}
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

  // 合同表格列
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
      title: '月租金(元)',
      dataIndex: 'monthlyRent',
      key: 'monthlyRent',
      render: (v: number) => v?.toLocaleString() || '-'
    },
    {
      title: '租期',
      key: 'period',
      render: (_: any, record: LeaseContract) => (
        `${record.startDate} ~ ${record.endDate}`
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={contractStatusColors[status]}>
          {contractStatusNames[status]}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: LeaseContract) => (
        <Space size="small">
          <Button 
            type="link" 
            icon={<EyeOutlined />} 
            onClick={() => handleViewContract(record)}
          >
            详情
          </Button>
          {(record.status === 'active' || record.status === 'expired') && isProperty && (
            <Button 
              type="link" 
              icon={<RedoOutlined />} 
              onClick={() => handleRenewContract(record)}
            >
              续约
            </Button>
          )}
          {record.status === 'active' && isProperty && (
            <Popconfirm
              title="确定要解约吗？"
              onConfirm={() => handleTerminateContract(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" danger icon={<CloseOutlined />}>
                解约
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ];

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
    }
  ];

  // 租户操作
  const handleAddTenant = () => {
    setEditingTenant(null);
    tenantForm.resetFields();
    setTenantModalVisible(true);
  };

  const handleEditTenant = (tenant: Tenant) => {
    setEditingTenant(tenant);
    tenantForm.setFieldsValue(tenant);
    setTenantModalVisible(true);
  };

  const handleDeleteTenant = async (id: number) => {
    try {
      await leaseApi.deleteTenant(id);
      message.success('删除成功');
      fetchTenants();
      fetchAllTenants();
    } catch (error) {
      console.error('删除租户失败:', error);
    }
  };

  const handleTenantSubmit = async (values: any) => {
    try {
      if (editingTenant) {
        await leaseApi.updateTenant(editingTenant.id, values);
        message.success('更新成功');
      } else {
        await leaseApi.createTenant(values);
        message.success('创建成功');
      }
      setTenantModalVisible(false);
      fetchTenants();
      fetchAllTenants();
    } catch (error) {
      console.error('保存租户失败:', error);
    }
  };

  // 合同操作
  const handleAddContract = () => {
    setEditingContract(null);
    contractForm.resetFields();
    setContractModalVisible(true);
  };

  const handleViewContract = async (contract: LeaseContract) => {
    try {
      const res = await leaseApi.getContractById(contract.id);
      setViewingContract(res);
      setContractDetailVisible(true);
    } catch (error) {
      console.error('获取合同详情失败:', error);
    }
  };

  const handleTerminateContract = async (id: number) => {
    try {
      await leaseApi.terminateContract(id);
      message.success('解约成功');
      fetchContracts();
    } catch (error) {
      console.error('解约失败:', error);
    }
  };

  const handleContractSubmit = async (values: any) => {
    try {
      const data = {
        ...values,
        startDate: values.period[0].format('YYYY-MM-DD'),
        endDate: values.period[1].format('YYYY-MM-DD')
      };
      delete data.period;

      await leaseApi.createContract(data);
      message.success('创建成功');
      setContractModalVisible(false);
      fetchContracts();
      fetchVacantUnits();
    } catch (error) {
      console.error('保存合同失败:', error);
    }
  };

  // 续约操作
  const handleRenewContract = (contract: LeaseContract) => {
    setRenewingContract(contract);
    renewForm.resetFields();
    // 设置默认值：新结束日期为原结束日期加一年
    if (contract.endDate) {
      const endDate = dayjs(contract.endDate);
      renewForm.setFieldsValue({
        newMonthlyRent: contract.monthlyRent,
        description: `续约合同 - 原合同号: ${contract.contractNo}`
      });
    }
    setRenewModalVisible(true);
  };

  const handleRenewSubmit = async (values: any) => {
    try {
      const data = {
        newEndDate: values.newEndDate.format('YYYY-MM-DD'),
        newMonthlyRent: values.newMonthlyRent,
        description: values.description
      };

      if (renewingContract) {
        await leaseApi.renewContract(renewingContract.id, data);
        message.success('续约成功');
        setRenewModalVisible(false);
        fetchContracts();
      }
    } catch (error) {
      console.error('续约失败:', error);
    }
  };

  const tabItems = [
    {
      key: 'tenants',
      label: '租户管理',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Input.Search
                placeholder="搜索公司名称/联系人"
                allowClear
                value={tenantKeyword}
                onChange={(e) => setTenantKeyword(e.target.value)}
                onSearch={() => fetchTenants()}
                style={{ width: 300 }}
              />
            </Col>
            <Col>
              {isProperty && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddTenant}>
                  新增租户
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={tenantColumns}
            dataSource={tenants}
            rowKey="id"
            loading={loading}
            pagination={{
              ...tenantPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchTenants(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'contracts',
      label: '合同管理',
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择租户"
                allowClear
                value={contractTenantId}
                onChange={(value) => setContractTenantId(value)}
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
                value={contractStatus}
                onChange={(value) => setContractStatus(value)}
                style={{ width: 150, marginRight: 8 }}
              >
                {Object.entries(contractStatusNames).map(([key, name]) => (
                  <Option key={key} value={key}>
                    {name}
                  </Option>
                ))}
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchContracts()}>
                查询
              </Button>
            </Col>
            <Col>
              {isProperty && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddContract}>
                  签订合同
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={contractColumns}
            dataSource={contracts}
            rowKey="id"
            loading={loading}
            pagination={{
              ...contractPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchContracts(page, pageSize)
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
          <Row style={{ marginBottom: 16 }} align="middle">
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
    }
  ];

  return (
    <div>
      <div className="page-header">
        <Title level={3} style={{ margin: 0 }}>租赁管理</Title>
      </div>

      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
        />
      </Card>

      {/* 租户模态框 */}
      <Modal
        title={editingTenant ? '编辑租户' : '新增租户'}
        open={tenantModalVisible}
        onCancel={() => setTenantModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={tenantForm}
          layout="vertical"
          onFinish={handleTenantSubmit}
        >
          <Form.Item
            name="companyName"
            label="公司名称"
            rules={[{ required: true, message: '请输入公司名称' }]}
          >
            <Input placeholder="请输入公司名称" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="contactPerson"
                label="联系人"
                rules={[{ required: true, message: '请输入联系人' }]}
              >
                <Input placeholder="请输入联系人" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="phone"
                label="联系电话"
              >
                <Input placeholder="请输入联系电话" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="email"
                label="邮箱"
              >
                <Input placeholder="请输入邮箱" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="industry"
                label="行业"
              >
                <Input placeholder="请输入行业" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="businessLicense"
            label="营业执照号"
          >
            <Input placeholder="请输入营业执照号" />
          </Form.Item>
          <Form.Item
            name="address"
            label="地址"
          >
            <TextArea rows={2} placeholder="请输入地址" />
          </Form.Item>
          {editingTenant && (
            <Form.Item
              name="status"
              label="状态"
            >
              <Select>
                <Option value={1}>正常</Option>
                <Option value={0}>禁用</Option>
              </Select>
            </Form.Item>
          )}
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setTenantModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 合同模态框 */}
      <Modal
        title="签订合同"
        open={contractModalVisible}
        onCancel={() => setContractModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={contractForm}
          layout="vertical"
          onFinish={handleContractSubmit}
        >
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
          <Form.Item
            name="unitId"
            label="单元"
            rules={[{ required: true, message: '请选择单元' }]}
          >
            <Select placeholder="请选择空置单元">
              {vacantUnits.map((unit) => (
                <Option key={unit.id} value={unit.id}>
                  {unit.unitBuilding?.name} {unit.floor?.floorName} {unit.unitNumber}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="period"
            label="租期"
            rules={[{ required: true, message: '请选择租期' }]}
          >
            <RangePicker
              style={{ width: '100%' }}
              placeholder={['开始日期', '结束日期']}
              format="YYYY-MM-DD"
            />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="monthlyRent"
                label="月租金(元)"
                rules={[{ required: true, message: '请输入月租金' }]}
              >
                <InputNumber min={0} placeholder="请输入月租金" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="deposit"
                label="押金(元)"
              >
                <InputNumber min={0} placeholder="请输入押金" style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="paymentMethod"
                label="付款方式"
              >
                <Select placeholder="请选择付款方式">
                  <Option value="monthly">月付</Option>
                  <Option value="quarterly">季付</Option>
                  <Option value="half_year">半年付</Option>
                  <Option value="yearly">年付</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="paymentDays"
                label="付款天数"
              >
                <InputNumber min={1} max={30} placeholder="每月付款天数" style={{ width: '100%' }} />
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
            <Button onClick={() => setContractModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 续约模态框 */}
      <Modal
        title="续约合同"
        open={renewModalVisible}
        onCancel={() => setRenewModalVisible(false)}
        footer={null}
        width={500}
      >
        {renewingContract && (
          <div style={{ marginBottom: 16 }}>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="原合同编号">{renewingContract.contractNo}</Descriptions.Item>
              <Descriptions.Item label="租户">{renewingContract.tenant?.companyName}</Descriptions.Item>
              <Descriptions.Item label="原租期">{renewingContract.startDate} ~ {renewingContract.endDate}</Descriptions.Item>
              <Descriptions.Item label="原月租金">{renewingContract.monthlyRent?.toLocaleString()} 元</Descriptions.Item>
            </Descriptions>
          </div>
        )}
        <Form
          form={renewForm}
          layout="vertical"
          onFinish={handleRenewSubmit}
        >
          <Form.Item
            name="newEndDate"
            label="新的结束日期"
            rules={[{ required: true, message: '请选择新的结束日期' }]}
          >
            <DatePicker 
              style={{ width: '100%' }} 
              placeholder="请选择新的结束日期"
              disabledDate={(current) => {
                // 新结束日期必须晚于原合同结束日期
                if (renewingContract?.endDate) {
                  return current && current < dayjs(renewingContract.endDate).add(1, 'day');
                }
                return current && current < dayjs().add(1, 'day');
              }}
            />
          </Form.Item>
          <Form.Item
            name="newMonthlyRent"
            label="新的月租金(元)"
            rules={[{ required: true, message: '请输入月租金' }]}
          >
            <InputNumber min={0} placeholder="请输入月租金" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="description"
            label="备注"
          >
            <TextArea rows={3} placeholder="请输入备注" />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setRenewModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定续约
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 合同详情模态框 */}
      <Modal
        title="合同详情"
        open={contractDetailVisible}
        onCancel={() => setContractDetailVisible(false)}
        footer={[
          <Button key="close" onClick={() => setContractDetailVisible(false)}>
            关闭
          </Button>
        ]}
        width={800}
      >
        {viewingContract && (
          <div>
            <Descriptions bordered column={2}>
              <Descriptions.Item label="合同编号">{viewingContract.contractNo}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={contractStatusColors[viewingContract.status]}>
                  {contractStatusNames[viewingContract.status]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="租户">{viewingContract.tenant?.companyName}</Descriptions.Item>
              <Descriptions.Item label="联系人">{viewingContract.tenant?.contactPerson}</Descriptions.Item>
              <Descriptions.Item label="单元">
                {viewingContract.unit ? `${viewingContract.unit.unitBuilding?.name} ${viewingContract.unit.floor?.floorName} ${viewingContract.unit.unitNumber}` : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="面积">{viewingContract.unit?.area} ㎡</Descriptions.Item>
              <Descriptions.Item label="月租金">{viewingContract.monthlyRent?.toLocaleString()} 元</Descriptions.Item>
              <Descriptions.Item label="押金">{viewingContract.deposit?.toLocaleString() || '-'} 元</Descriptions.Item>
              <Descriptions.Item label="租期" span={2}>
                {viewingContract.startDate} ~ {viewingContract.endDate}
              </Descriptions.Item>
              <Descriptions.Item label="付款方式">{viewingContract.paymentMethod}</Descriptions.Item>
              <Descriptions.Item label="付款天数">每月 {viewingContract.paymentDays} 日</Descriptions.Item>
            </Descriptions>

            {viewingContract.bills && viewingContract.bills.length > 0 && (
              <>
                <Divider orientation="left">账单列表</Divider>
                <Table
                  columns={[
                    { title: '账单编号', dataIndex: 'billNo', key: 'billNo' },
                    { title: '周期', dataIndex: 'billPeriod', key: 'billPeriod' },
                    { 
                      title: '金额(元)', 
                      dataIndex: 'amount', 
                      key: 'amount',
                      render: (v: number) => v?.toLocaleString()
                    },
                    { 
                      title: '已付(元)', 
                      dataIndex: 'paidAmount', 
                      key: 'paidAmount',
                      render: (v: number) => v?.toLocaleString()
                    },
                    { 
                      title: '未付(元)', 
                      dataIndex: 'unpaidAmount', 
                      key: 'unpaidAmount',
                      render: (v: number) => v?.toLocaleString()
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
                    }
                  ]}
                  dataSource={viewingContract.bills}
                  rowKey="id"
                  pagination={false}
                  size="small"
                />
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default LeasesPage;
