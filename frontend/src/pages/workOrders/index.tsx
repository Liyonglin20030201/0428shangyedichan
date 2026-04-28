import React, { useState, useEffect } from 'react';
import {
  Card,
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
  Tag,
  Typography,
  Row,
  Col,
  Statistic,
  Descriptions,
  Divider
} from 'antd';
import { PlusOutlined, SearchOutlined, EditOutlined, EyeOutlined, UserOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { workOrderApi, leaseApi, assetApi, userApi } from '@/services/api';
import { WorkOrder, Tenant, Unit, Building, Floor, User } from '@/types';
import { useAuthStore } from '@/store';
import dayjs from 'dayjs';

const { Title } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const orderTypeNames: Record<string, string> = {
  'repair': '报修',
  'cleaning': '保洁',
  'other': '其他'
};

const orderTypeColors: Record<string, string> = {
  'repair': 'red',
  'cleaning': 'blue',
  'other': 'default'
};

const orderStatusNames: Record<string, string> = {
  'pending': '待处理',
  'assigned': '已派单',
  'processing': '处理中',
  'completed': '已完成',
  'cancelled': '已取消'
};

const orderStatusColors: Record<string, string> = {
  'pending': 'default',
  'assigned': 'warning',
  'processing': 'processing',
  'completed': 'success',
  'cancelled': 'error'
};

const priorityNames: Record<string, string> = {
  'low': '低',
  'medium': '中',
  'high': '高',
  'urgent': '紧急'
};

const priorityColors: Record<string, string> = {
  'low': 'default',
  'medium': 'blue',
  'high': 'orange',
  'urgent': 'red'
};

const WorkOrdersPage: React.FC = () => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);

  // 工单状态
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [orderModalVisible, setOrderModalVisible] = useState(false);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [editingOrder, setEditingOrder] = useState<WorkOrder | null>(null);
  const [viewingOrder, setViewingOrder] = useState<WorkOrder | null>(null);
  const [orderForm] = Form.useForm();
  const [assignForm] = Form.useForm();

  // 筛选条件
  const [filterType, setFilterType] = useState<string | undefined>();
  const [filterStatus, setFilterStatus] = useState<string | undefined>();
  const [filterPriority, setFilterPriority] = useState<string | undefined>();
  const [keyword, setKeyword] = useState('');

  // 关联数据
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [occupiedUnits, setOccupiedUnits] = useState<(Unit & { unitBuilding?: Building; floor?: Floor })[]>([]);
  const [propertyUsers, setPropertyUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<any>(null);

  const isProperty = user?.role === 'admin' || user?.role === 'property';

  // 获取关联数据
  useEffect(() => {
    fetchTenants();
    fetchOccupiedUnits();
    fetchPropertyUsers();
    fetchStats();
  }, []);

  const fetchTenants = async () => {
    try {
      const res = await leaseApi.getAllTenants();
      setTenants(res.data);
    } catch (error) {
      console.error('获取租户列表失败:', error);
    }
  };

  const fetchOccupiedUnits = async () => {
    try {
      const res = await assetApi.getUnits({ status: 'occupied', pageSize: 100 });
      setOccupiedUnits(res.data);
    } catch (error) {
      console.error('获取已出租单元失败:', error);
    }
  };

  const fetchPropertyUsers = async () => {
    try {
      const res = await userApi.getList({ pageSize: 100 });
      setPropertyUsers(res.data.filter(u => u.role === 'admin' || u.role === 'property'));
    } catch (error) {
      console.error('获取物业人员失败:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await workOrderApi.getStats();
      setStats(res);
    } catch (error) {
      console.error('获取工单统计失败:', error);
    }
  };

  // 获取工单列表
  const fetchWorkOrders = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (filterType) {
        params.orderType = filterType;
      }
      if (filterStatus) {
        params.status = filterStatus;
      }
      if (filterPriority) {
        params.priority = filterPriority;
      }
      if (keyword) {
        params.keyword = keyword;
      }

      const res = await workOrderApi.getList(params);
      setWorkOrders(res.data);
      setPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取工单列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkOrders();
  }, []);

  // 工单表格列
  const columns = [
    {
      title: '工单编号',
      dataIndex: 'orderNo',
      key: 'orderNo'
    },
    {
      title: '类型',
      dataIndex: 'orderType',
      key: 'orderType',
      render: (type: string) => (
        <Tag color={orderTypeColors[type]}>
          {orderTypeNames[type]}
        </Tag>
      )
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true
    },
    {
      title: '单元',
      key: 'unit',
      render: (_: any, record: WorkOrder) => (
        record.orderUnit ? `${record.orderUnit.unitBuilding?.name || ''} ${record.orderUnit.floor?.floorName || ''} ${record.orderUnit.unitNumber}` : '-'
      )
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      render: (priority: string) => (
        <Tag color={priorityColors[priority]}>
          {priorityNames[priority]}
        </Tag>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={orderStatusColors[status]}>
          {orderStatusNames[status]}
        </Tag>
      )
    },
    {
      title: '处理人',
      dataIndex: ['assignee', 'name'],
      key: 'assignee'
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD HH:mm') : '-'
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: WorkOrder) => (
        <Space size="small">
          <Button 
            type="link" 
            icon={<EyeOutlined />} 
            onClick={() => handleViewOrder(record)}
          >
            详情
          </Button>
          {(record.status === 'pending' || record.status === 'assigned') && (
            <Button 
              type="link" 
              icon={<EditOutlined />} 
              onClick={() => handleEditOrder(record)}
              disabled={!isProperty}
            >
              编辑
            </Button>
          )}
          {record.status === 'pending' && isProperty && (
            <Button 
              type="link" 
              onClick={() => handleAssignOrder(record)}
            >
              派单
            </Button>
          )}
          {record.status === 'assigned' && (
            <Button 
              type="link" 
              onClick={() => handleStartOrder(record.id)}
              disabled={!isProperty && user?.id !== record.assigneeId}
            >
              开始处理
            </Button>
          )}
          {record.status === 'processing' && (
            <Button 
              type="link" 
              onClick={() => handleCompleteOrder(record)}
              disabled={!isProperty && user?.id !== record.assigneeId}
            >
              完成
            </Button>
          )}
        </Space>
      )
    }
  ];

  // 工单操作
  const handleAddOrder = () => {
    setEditingOrder(null);
    orderForm.resetFields();
    setOrderModalVisible(true);
  };

  const handleEditOrder = (order: WorkOrder) => {
    setEditingOrder(order);
    orderForm.setFieldsValue(order);
    setOrderModalVisible(true);
  };

  const handleViewOrder = async (order: WorkOrder) => {
    try {
      const res = await workOrderApi.getById(order.id);
      setViewingOrder(res);
      setDetailModalVisible(true);
    } catch (error) {
      console.error('获取工单详情失败:', error);
    }
  };

  const handleAssignOrder = (order: WorkOrder) => {
    setEditingOrder(order);
    assignForm.resetFields();
    setAssignModalVisible(true);
  };

  const handleStartOrder = async (id: number) => {
    try {
      await workOrderApi.start(id);
      message.success('已开始处理');
      fetchWorkOrders();
      fetchStats();
    } catch (error) {
      console.error('开始处理工单失败:', error);
    }
  };

  const handleCompleteOrder = (order: WorkOrder) => {
    Modal.confirm({
      title: '完成工单',
      icon: <EditOutlined />,
      content: (
        <div>
          <Form layout="vertical" onFinish={async (values) => {
            try {
              await workOrderApi.complete(order.id, values);
              message.success('工单已完成');
              Modal.destroyAll();
              fetchWorkOrders();
              fetchStats();
            } catch (error) {
              console.error('完成工单失败:', error);
            }
          }}>
            <Form.Item name="result" label="处理结果">
              <TextArea rows={3} placeholder="请输入处理结果" />
            </Form.Item>
            <Form.Item name="cost" label="费用(元)">
              <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入费用" />
            </Form.Item>
          </Form>
        </div>
      ),
      okText: '确定',
      cancelText: '取消',
      onOk: () => {
        const form = document.querySelector('.ant-modal-content form');
        if (form) {
          form.dispatchEvent(new Event('submit', { bubbles: true }));
        }
      }
    });
  };

  const handleOrderSubmit = async (values: any) => {
    try {
      if (editingOrder) {
        await workOrderApi.update(editingOrder.id, values);
        message.success('更新成功');
      } else {
        await workOrderApi.create(values);
        message.success('创建成功');
      }
      setOrderModalVisible(false);
      fetchWorkOrders();
      fetchStats();
    } catch (error) {
      console.error('保存工单失败:', error);
    }
  };

  const handleAssignSubmit = async (values: any) => {
    try {
      if (editingOrder) {
        await workOrderApi.assign(editingOrder.id, values);
        message.success('派单成功');
      }
      setAssignModalVisible(false);
      fetchWorkOrders();
      fetchStats();
    } catch (error) {
      console.error('派单失败:', error);
    }
  };

  return (
    <div>
      <div className="page-header">
        <Title level={3} style={{ margin: 0 }}>工单管理</Title>
      </div>

      {/* 统计卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="待处理"
              value={stats?.pendingOrders || 0}
              valueStyle={{ color: '#faad14' }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="处理中"
              value={stats?.processingOrders || 0}
              valueStyle={{ color: '#1890ff' }}
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="今日完成"
              value={stats?.completedToday || 0}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        {/* 筛选栏 */}
        <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
          <Col>
            <Select
              placeholder="工单类型"
              allowClear
              value={filterType}
              onChange={(value) => setFilterType(value)}
              style={{ width: 120, marginRight: 8 }}
            >
              {Object.entries(orderTypeNames).map(([key, name]) => (
                <Option key={key} value={key}>
                  {name}
                </Option>
              ))}
            </Select>
            <Select
              placeholder="状态"
              allowClear
              value={filterStatus}
              onChange={(value) => setFilterStatus(value)}
              style={{ width: 120, marginRight: 8 }}
            >
              {Object.entries(orderStatusNames).map(([key, name]) => (
                <Option key={key} value={key}>
                  {name}
                </Option>
              ))}
            </Select>
            <Select
              placeholder="优先级"
              allowClear
              value={filterPriority}
              onChange={(value) => setFilterPriority(value)}
              style={{ width: 120, marginRight: 8 }}
            >
              {Object.entries(priorityNames).map(([key, name]) => (
                <Option key={key} value={key}>
                  {name}
                </Option>
              ))}
            </Select>
            <Input.Search
              placeholder="搜索工单"
              allowClear
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onSearch={() => fetchWorkOrders()}
              style={{ width: 200, marginRight: 8 }}
            />
            <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchWorkOrders()}>
              查询
            </Button>
          </Col>
          <Col>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAddOrder}>
              新增工单
            </Button>
          </Col>
        </Row>

        {/* 表格 */}
        <Table
          columns={columns}
          dataSource={workOrders}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (page, pageSize) => fetchWorkOrders(page, pageSize)
          }}
        />
      </Card>

      {/* 工单模态框 */}
      <Modal
        title={editingOrder ? '编辑工单' : '新增工单'}
        open={orderModalVisible}
        onCancel={() => setOrderModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={orderForm}
          layout="vertical"
          onFinish={handleOrderSubmit}
        >
          <Form.Item
            name="orderType"
            label="工单类型"
            rules={[{ required: true, message: '请选择工单类型' }]}
          >
            <Select placeholder="请选择工单类型">
              {Object.entries(orderTypeNames).map(([key, name]) => (
                <Option key={key} value={key}>
                  {name}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="unitId"
                label="关联单元"
              >
                <Select placeholder="请选择单元（可选）">
                  {occupiedUnits.map((unit) => (
                    <Option key={unit.id} value={unit.id}>
                      {unit.unitBuilding?.name} {unit.floor?.floorName} {unit.unitNumber}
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
                <Select placeholder="请选择租户（可选）">
                  {tenants.map((tenant) => (
                    <Option key={tenant.id} value={tenant.id}>
                      {tenant.companyName}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="contactPerson"
                label="联系人"
              >
                <Input placeholder="请输入联系人" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="contactPhone"
                label="联系电话"
              >
                <Input placeholder="请输入联系电话" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="title"
            label="工单标题"
            rules={[{ required: true, message: '请输入工单标题' }]}
          >
            <Input placeholder="请输入工单标题" />
          </Form.Item>
          <Form.Item
            name="description"
            label="工单描述"
          >
            <TextArea rows={4} placeholder="请输入工单描述" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="priority"
                label="优先级"
              >
                <Select placeholder="请选择优先级">
                  {Object.entries(priorityNames).map(([key, name]) => (
                    <Option key={key} value={key}>
                      {name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="dueDate"
                label="要求完成日期"
              >
                <DatePicker style={{ width: '100%' }} placeholder="请选择要求完成日期" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setOrderModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 派单模态框 */}
      <Modal
        title="派单"
        open={assignModalVisible}
        onCancel={() => setAssignModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form
          form={assignForm}
          layout="vertical"
          onFinish={handleAssignSubmit}
        >
          <Form.Item
            name="assigneeId"
            label="处理人"
            rules={[{ required: true, message: '请选择处理人' }]}
          >
            <Select placeholder="请选择处理人">
              {propertyUsers.map((user) => (
                <Option key={user.id} value={user.id}>
                  {user.name}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="estimatedTime"
            label="预计处理时间(小时)"
          >
            <InputNumber min={1} placeholder="请输入预计处理时间" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setAssignModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 工单详情模态框 */}
      <Modal
        title="工单详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailModalVisible(false)}>
            关闭
          </Button>
        ]}
        width={600}
      >
        {viewingOrder && (
          <div>
            <Descriptions bordered column={2}>
              <Descriptions.Item label="工单编号">{viewingOrder.orderNo}</Descriptions.Item>
              <Descriptions.Item label="工单类型">
                <Tag color={orderTypeColors[viewingOrder.orderType]}>
                  {orderTypeNames[viewingOrder.orderType]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="标题" span={2}>{viewingOrder.title}</Descriptions.Item>
              <Descriptions.Item label="优先级">
                <Tag color={priorityColors[viewingOrder.priority]}>
                  {priorityNames[viewingOrder.priority]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={orderStatusColors[viewingOrder.status]}>
                  {orderStatusNames[viewingOrder.status]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="单元">
                {viewingOrder.orderUnit ? `${viewingOrder.orderUnit.unitBuilding?.name} ${viewingOrder.orderUnit.floor?.floorName} ${viewingOrder.orderUnit.unitNumber}` : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="租户">
                {viewingOrder.orderTenant?.companyName || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="联系人">
                {viewingOrder.contactPerson || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="联系电话">
                {viewingOrder.contactPhone || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="报告人">
                {viewingOrder.reporter?.name || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="处理人">
                {viewingOrder.assignee?.name || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="要求完成日期">
                {viewingOrder.dueDate || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="预计处理时间">
                {viewingOrder.estimatedTime ? `${viewingOrder.estimatedTime} 小时` : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="描述" span={2}>
                {viewingOrder.description || '-'}
              </Descriptions.Item>
            </Descriptions>

            {viewingOrder.result && (
              <>
                <Divider orientation="left">处理结果</Divider>
                <Descriptions bordered column={2}>
                  <Descriptions.Item label="处理结果" span={2}>
                    {viewingOrder.result}
                  </Descriptions.Item>
                  <Descriptions.Item label="费用">
                    {viewingOrder.cost ? `¥${viewingOrder.cost}` : '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="完成时间">
                    {viewingOrder.completedDate ? dayjs(viewingOrder.completedDate).format('YYYY-MM-DD HH:mm') : '-'}
                  </Descriptions.Item>
                </Descriptions>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default WorkOrdersPage;
