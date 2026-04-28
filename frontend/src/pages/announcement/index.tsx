import React, { useState, useEffect } from 'react';
import {
  Card, Table, Button, Modal, Form, Input, Select, DatePicker,
  Row, Col, Statistic, Tag, message, Space, Typography, Popconfirm,
  Divider, Tabs, Descriptions, Alert, Badge, Radio, Checkbox,
  Tooltip, Popover, List, Avatar, Transfer
} from 'antd';
import {
  BellOutlined, PlusOutlined, SearchOutlined, EditOutlined,
  MessageOutlined, SendOutlined, CheckCircleOutlined,
  WarningOutlined, ExclamationCircleOutlined, InfoCircleOutlined,
  ReadOutlined, UnorderedListOutlined, MailOutlined, MobileOutlined,
  CalendarOutlined, AppstoreOutlined
} from '@ant-design/icons';
import { announcementApi, leaseApi, financeApi, userApi } from '@/services/api';
import { 
  Announcement, Message, Feedback, Notification, MessageStats,
  Tenant, User, Bill
} from '@/types';
import { useAuthStore } from '@/store';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;
const { RangePicker } = DatePicker;
const { TextArea: EditorArea } = Input;

const announcementTypeNames: Record<string, string> = {
  'system': '系统通知',
  'property': '物业通知',
  'emergency': '紧急通知',
  'activity': '活动通知'
};

const announcementTypeColors: Record<string, string> = {
  'system': 'default',
  'property': 'blue',
  'emergency': 'red',
  'activity': 'green'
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

const announcementStatusNames: Record<string, string> = {
  'draft': '草稿',
  'pending': '待审核',
  'published': '已发布',
  'withdrawn': '已撤回',
  'expired': '已过期'
};

const feedbackTypeNames: Record<string, string> = {
  'complaint': '投诉',
  'suggestion': '建议',
  'consult': '咨询',
  'praise': '表扬',
  'other': '其他'
};

const feedbackTypeColors: Record<string, string> = {
  'complaint': 'red',
  'suggestion': 'blue',
  'consult': 'default',
  'praise': 'green',
  'other': 'orange'
};

const feedbackStatusNames: Record<string, string> = {
  'pending': '待处理',
  'assigned': '已派单',
  'processing': '处理中',
  'replied': '已回复',
  'resolved': '已解决',
  'closed': '已关闭'
};

const feedbackStatusColors: Record<string, string> = {
  'pending': 'error',
  'assigned': 'warning',
  'processing': 'processing',
  'replied': 'default',
  'resolved': 'success',
  'closed': 'default'
};

const messageTypeNames: Record<string, string> = {
  'system': '系统消息',
  'property': '物业消息',
  'tenant': '租户消息',
  'bill': '账单消息',
  'work_order': '工单消息',
  'parking': '停车消息',
  'announcement': '公告消息'
};

const notificationTypeNames: Record<string, string> = {
  'sms': '短信',
  'email': '邮件',
  'app_push': 'App推送',
  'wechat': '微信',
  'system': '系统'
};

const notificationStatusColors: Record<string, string> = {
  'pending': 'warning',
  'queued': 'default',
  'sending': 'processing',
  'sent': 'success',
  'delivered': 'blue',
  'read': 'default',
  'failed': 'error',
  'cancelled': 'default'
};

const AnnouncementPage: React.FC = () => {
  const { user } = useAuthStore();
  const isProperty = user?.role === 'property' || user?.role === 'admin';
  const isFinance = user?.role === 'finance' || user?.role === 'admin';

  const [activeTab, setActiveTab] = useState('announcements');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<MessageStats | null>(null);

  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [arrearsBills, setArrearsBills] = useState<Bill[]>([]);

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [announcementPagination, setAnnouncementPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [announcementType, setAnnouncementType] = useState<string | undefined>();
  const [announcementStatus, setAnnouncementStatus] = useState<string | undefined>();

  const [messages, setMessages] = useState<Message[]>([]);
  const [messagePagination, setMessagePagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [messageType, setMessageType] = useState<string | undefined>();
  const [messageIsRead, setMessageIsRead] = useState<boolean | undefined>();

  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [feedbackPagination, setFeedbackPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [feedbackType, setFeedbackType] = useState<string | undefined>();
  const [feedbackStatus, setFeedbackStatus] = useState<string | undefined>();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationPagination, setNotificationPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [notificationType, setNotificationType] = useState<string | undefined>();
  const [notificationStatus, setNotificationStatus] = useState<string | undefined>();

  const [announcementModalVisible, setAnnouncementModalVisible] = useState(false);
  const [announcementForm] = Form.useForm();

  const [announcementDetailVisible, setAnnouncementDetailVisible] = useState(false);
  const [currentAnnouncement, setCurrentAnnouncement] = useState<Announcement | null>(null);

  const [feedbackDetailVisible, setFeedbackDetailVisible] = useState(false);
  const [currentFeedback, setCurrentFeedback] = useState<Feedback | null>(null);
  const [replyForm] = Form.useForm();

  const [arrearsModalVisible, setArrearsModalVisible] = useState(false);
  const [selectedArrearsBills, setSelectedArrearsBills] = useState<number[]>([]);

  useEffect(() => {
    fetchTenants();
    fetchUsers();
    fetchStats();
  }, []);

  useEffect(() => {
    if (activeTab === 'announcements') {
      fetchAnnouncements();
    } else if (activeTab === 'messages') {
      fetchMessages();
    } else if (activeTab === 'feedbacks') {
      fetchFeedbacks();
    } else if (activeTab === 'notifications') {
      fetchNotifications();
    }
  }, [activeTab]);

  const fetchTenants = async () => {
    try {
      const res = await leaseApi.getAllTenants();
      setTenants(res.data);
    } catch (error) {
      console.error('获取租户列表失败:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await userApi.getList({ pageSize: 1000 });
      setUsers(res.data);
    } catch (error) {
      console.error('获取用户列表失败:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await announcementApi.getStats();
      setStats(res);
    } catch (error) {
      console.error('获取消息统计失败:', error);
    }
  };

  const fetchAnnouncements = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (announcementType) params.announcementType = announcementType;
      if (announcementStatus) params.status = announcementStatus;

      const res = await announcementApi.getAnnouncements(params);
      setAnnouncements(res.data);
      setAnnouncementPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取公告列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (messageType) params.messageType = messageType;
      if (messageIsRead !== undefined) params.isRead = messageIsRead;

      const res = await announcementApi.getMessages(params);
      setMessages(res.data);
      setMessagePagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取消息列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFeedbacks = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (feedbackType) params.feedbackType = feedbackType;
      if (feedbackStatus) params.status = feedbackStatus;

      const res = await announcementApi.getFeedbacks(params);
      setFeedbacks(res.data);
      setFeedbackPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取反馈列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifications = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const params: any = { page, pageSize };
      if (notificationType) params.notificationType = notificationType;
      if (notificationStatus) params.status = notificationStatus;

      const res = await announcementApi.getNotifications(params);
      setNotifications(res.data);
      setNotificationPagination({
        current: res.page,
        pageSize: res.pageSize,
        total: res.total
      });
    } catch (error) {
      console.error('获取通知列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAnnouncement = () => {
    announcementForm.resetFields();
    setAnnouncementModalVisible(true);
  };

  const handleAnnouncementSubmit = async (values: any) => {
    try {
      const data = {
        ...values,
        publishDate: values.publishDate?.toDate() || new Date(),
        expireDate: values.expireDate?.toDate(),
        isPopup: values.isPopup || false,
        requireConfirmation: values.requireConfirmation || false,
        status: values.status || 'published'
      };

      await announcementApi.createAnnouncement(data);
      message.success('公告发布成功');
      setAnnouncementModalVisible(false);
      fetchAnnouncements();
      fetchStats();
    } catch (error) {
      console.error('发布公告失败:', error);
      message.error('发布公告失败');
    }
  };

  const handleViewAnnouncement = (record: Announcement) => {
    setCurrentAnnouncement(record);
    setAnnouncementDetailVisible(true);
  };

  const handleViewFeedback = (record: Feedback) => {
    setCurrentFeedback(record);
    replyForm.resetFields();
    setFeedbackDetailVisible(true);
  };

  const handleAssignFeedback = async (id: number, assigneeId: number) => {
    try {
      await announcementApi.assignFeedback(id, { assigneeId });
      message.success('派单成功');
      fetchFeedbacks();
      fetchStats();
    } catch (error) {
      console.error('派单失败:', error);
      message.error('派单失败');
    }
  };

  const handleReplyFeedback = async (values: any) => {
    if (!currentFeedback) return;
    
    try {
      await announcementApi.replyFeedback(currentFeedback.id, {
        content: values.content,
        resolve: values.resolve || false
      });
      message.success('回复成功');
      setFeedbackDetailVisible(false);
      fetchFeedbacks();
      fetchStats();
    } catch (error) {
      console.error('回复失败:', error);
      message.error('回复失败');
    }
  };

  const handleOpenArrearsModal = async () => {
    try {
      const billsRes = await leaseApi.getBills({ 
        pageSize: 1000, 
        status: 'unpaid' 
      });
      setArrearsBills(billsRes.data);
      setSelectedArrearsBills([]);
      setArrearsModalVisible(true);
    } catch (error) {
      console.error('获取欠款账单失败:', error);
      message.error('获取欠款账单失败');
    }
  };

  const handleSendArrearsNotification = async () => {
    if (selectedArrearsBills.length === 0) {
      message.warning('请选择要催缴的账单');
      return;
    }

    try {
      await announcementApi.createArrearsNotification({
        billIds: selectedArrearsBills,
        channels: ['sms', 'email', 'app']
      });
      message.success(`已为 ${selectedArrearsBills.length} 个账单创建催缴通知`);
      setArrearsModalVisible(false);
      fetchNotifications();
      fetchStats();
    } catch (error) {
      console.error('发送催缴通知失败:', error);
      message.error('发送催缴通知失败');
    }
  };

  const announcementColumns = [
    {
      title: '公告编号',
      dataIndex: 'announcementNo',
      key: 'announcementNo'
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true
    },
    {
      title: '类型',
      dataIndex: 'announcementType',
      key: 'announcementType',
      render: (type: string) => (
        <Tag color={announcementTypeColors[type]}>
          {announcementTypeNames[type]}
        </Tag>
      )
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      render: (p: string) => (
        <Tag color={priorityColors[p]}>
          {priorityNames[p]}
        </Tag>
      )
    },
    {
      title: '发布时间',
      dataIndex: 'publishDate',
      key: 'publishDate',
      render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '阅读/确认',
      key: 'stats',
      render: (_: any, record: Announcement) => (
        <div>
          <div>阅读: {record.viewCount || 0}次</div>
          {record.requireConfirmation && (
            <div style={{ fontSize: '12px', color: '#999' }}>
              确认: {record.confirmCount || 0}/{record.totalTargetCount || '-'}
            </div>
          )}
        </div>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => announcementStatusNames[status]
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Announcement) => (
        <Space>
          <Button type="link" onClick={() => handleViewAnnouncement(record)}>
            详情
          </Button>
        </Space>
      )
    }
  ];

  const messageColumns = [
    {
      title: '消息编号',
      dataIndex: 'messageNo',
      key: 'messageNo'
    },
    {
      title: '类型',
      dataIndex: 'messageType',
      key: 'messageType',
      render: (type: string) => messageTypeNames[type]
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true
    },
    {
      title: '接收者',
      key: 'receiver',
      render: (_: any, record: Message) => (
        record.receiverTenant?.companyName || record.receiverUser?.name || '-'
      )
    },
    {
      title: '已读',
      dataIndex: 'isRead',
      key: 'isRead',
      render: (v: boolean) => (
        v ? <Tag color="success">已读</Tag> : <Tag color="error">未读</Tag>
      )
    },
    {
      title: '需要确认',
      dataIndex: 'requireConfirmation',
      key: 'requireConfirmation',
      render: (v: boolean, record: Message) => (
        v ? (
          record.isConfirmed ? (
            <Tag color="success">已确认</Tag>
          ) : (
            <Tag color="warning">待确认</Tag>
          )
        ) : '-'
      )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm')
    }
  ];

  const feedbackColumns = [
    {
      title: '反馈编号',
      dataIndex: 'feedbackNo',
      key: 'feedbackNo'
    },
    {
      title: '类型',
      dataIndex: 'feedbackType',
      key: 'feedbackType',
      render: (type: string) => (
        <Tag color={feedbackTypeColors[type]}>
          {feedbackTypeNames[type]}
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
      title: '租户',
      dataIndex: ['feedbackTenant', 'companyName'],
      key: 'tenant'
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      render: (p: string) => (
        <Tag color={priorityColors[p]}>
          {priorityNames[p]}
        </Tag>
      )
    },
    {
      title: '处理人',
      dataIndex: ['assignee', 'name'],
      key: 'assignee'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={feedbackStatusColors[status]}>
          {feedbackStatusNames[status]}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Feedback) => (
        <Space>
          <Button type="link" onClick={() => handleViewFeedback(record)}>
            详情
          </Button>
          {isProperty && record.status === 'pending' && (
            <Select
              placeholder="派单"
              style={{ width: 100 }}
              onChange={(value) => handleAssignFeedback(record.id, value)}
              allowClear
            >
              {users.filter(u => u.role === 'property' || u.role === 'admin').map((u) => (
                <Option key={u.id} value={u.id}>{u.name}</Option>
              ))}
            </Select>
          )}
        </Space>
      )
    }
  ];

  const notificationColumns = [
    {
      title: '通知编号',
      dataIndex: 'notificationNo',
      key: 'notificationNo'
    },
    {
      title: '类型',
      dataIndex: 'notificationType',
      key: 'notificationType',
      render: (type: string) => notificationTypeNames[type]
    },
    {
      title: '触发方式',
      dataIndex: 'triggerType',
      key: 'triggerType'
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true
    },
    {
      title: '接收者',
      dataIndex: ['receiverTenant', 'companyName'],
      key: 'receiver'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={notificationStatusColors[status]}>
          {status}
        </Tag>
      )
    },
    {
      title: '发送时间',
      dataIndex: 'sentAt',
      key: 'sentAt',
      render: (v: string) => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-'
    }
  ];

  const tabItems = [
    {
      key: 'announcements',
      label: (
        <span>
          <BellOutlined /> 公告管理
        </span>
      ),
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择类型"
                allowClear
                value={announcementType}
                onChange={(value) => setAnnouncementType(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(announcementTypeNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Select
                placeholder="选择状态"
                allowClear
                value={announcementStatus}
                onChange={(value) => setAnnouncementStatus(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(announcementStatusNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchAnnouncements()}>
                查询
              </Button>
            </Col>
            <Col>
              {isProperty && (
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddAnnouncement}>
                  发布公告
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={announcementColumns}
            dataSource={announcements}
            rowKey="id"
            loading={loading}
            pagination={{
              ...announcementPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchAnnouncements(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'messages',
      label: (
        <span>
          <Badge count={stats?.messages.unread || 0}>
            <MessageOutlined /> 消息中心
          </Badge>
        </span>
      ),
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择类型"
                allowClear
                value={messageType}
                onChange={(value) => setMessageType(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(messageTypeNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Select
                placeholder="是否已读"
                allowClear
                value={messageIsRead}
                onChange={(value) => setMessageIsRead(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                <Option value={false}>未读</Option>
                <Option value={true}>已读</Option>
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchMessages()}>
                查询
              </Button>
            </Col>
          </Row>

          <Table
            columns={messageColumns}
            dataSource={messages}
            rowKey="id"
            loading={loading}
            pagination={{
              ...messagePagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchMessages(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'feedbacks',
      label: (
        <span>
          <Badge count={stats?.feedbacks.pending || 0}>
            <UnorderedListOutlined /> 租户反馈
          </Badge>
        </span>
      ),
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择类型"
                allowClear
                value={feedbackType}
                onChange={(value) => setFeedbackType(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(feedbackTypeNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Select
                placeholder="选择状态"
                allowClear
                value={feedbackStatus}
                onChange={(value) => setFeedbackStatus(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(feedbackStatusNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchFeedbacks()}>
                查询
              </Button>
            </Col>
          </Row>

          <Table
            columns={feedbackColumns}
            dataSource={feedbacks}
            rowKey="id"
            loading={loading}
            pagination={{
              ...feedbackPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchFeedbacks(page, pageSize)
            }}
          />
        </div>
      )
    },
    {
      key: 'notifications',
      label: (
        <span>
          <SendOutlined /> 通知记录
        </span>
      ),
      children: (
        <div>
          <Row style={{ marginBottom: 16 }} justify="space-between" align="middle">
            <Col>
              <Select
                placeholder="选择类型"
                allowClear
                value={notificationType}
                onChange={(value) => setNotificationType(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                {Object.entries(notificationTypeNames).map(([key, name]) => (
                  <Option key={key} value={key}>{name}</Option>
                ))}
              </Select>
              <Select
                placeholder="选择状态"
                allowClear
                value={notificationStatus}
                onChange={(value) => setNotificationStatus(value)}
                style={{ width: 120, marginRight: 8 }}
              >
                <Option value="pending">待发送</Option>
                <Option value="sent">已发送</Option>
                <Option value="failed">发送失败</Option>
              </Select>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchNotifications()}>
                查询
              </Button>
            </Col>
            <Col>
              {isFinance && (
                <Button 
                  type="primary" 
                  icon={<MobileOutlined />} 
                  onClick={handleOpenArrearsModal}
                >
                  欠款催缴
                </Button>
              )}
            </Col>
          </Row>

          <Table
            columns={notificationColumns}
            dataSource={notifications}
            rowKey="id"
            loading={loading}
            pagination={{
              ...notificationPagination,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              onChange: (page, pageSize) => fetchNotifications(page, pageSize)
            }}
          />
        </div>
      )
    }
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        <BellOutlined style={{ marginRight: 8 }} />
        公告沟通平台
      </Title>

      {stats && (
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col span={6}>
            <Card>
              <Statistic
                title="未读消息"
                value={stats.messages.unread}
                valueStyle={{ color: '#f5222d' }}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="待确认消息"
                value={stats.messages.unconfirmed}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="待处理反馈"
                value={stats.feedbacks.pending}
                valueStyle={{ color: '#fa8c16' }}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="待发送通知"
                value={stats.notifications.pending}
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
        title="发布公告"
        open={announcementModalVisible}
        onCancel={() => setAnnouncementModalVisible(false)}
        footer={null}
        width={800}
      >
        <Form
          form={announcementForm}
          layout="vertical"
          onFinish={handleAnnouncementSubmit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="title"
                label="公告标题"
                rules={[{ required: true, message: '请输入公告标题' }]}
              >
                <Input placeholder="请输入公告标题" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="announcementType"
                label="公告类型"
                rules={[{ required: true, message: '请选择公告类型' }]}
                initialValue="property"
              >
                <Select placeholder="请选择公告类型">
                  {Object.entries(announcementTypeNames).map(([key, name]) => (
                    <Option key={key} value={key}>{name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="priority"
                label="优先级"
                initialValue="medium"
              >
                <Select placeholder="请选择优先级">
                  {Object.entries(priorityNames).map(([key, name]) => (
                    <Option key={key} value={key}>{name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="targetType"
                label="目标范围"
                initialValue="all"
              >
                <Select placeholder="请选择目标范围">
                  <Option value="all">全部用户</Option>
                  <Option value="tenant">指定租户</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="publishDate"
                label="发布时间"
              >
                <DatePicker
                  showTime
                  style={{ width: '100%' }}
                  placeholder="留空则立即发布"
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="expireDate"
                label="过期时间"
              >
                <DatePicker
                  showTime
                  style={{ width: '100%' }}
                  placeholder="留空则不过期"
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="content"
            label="公告内容"
            rules={[{ required: true, message: '请输入公告内容' }]}
          >
            <TextArea rows={8} placeholder="请输入公告内容" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="isPopup"
                label="强制弹窗"
                valuePropName="checked"
                initialValue={false}
              >
                <Checkbox>开启后，用户登录时将强制弹出确认</Checkbox>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="requireConfirmation"
                label="需要确认"
                valuePropName="checked"
                initialValue={false}
              >
                <Checkbox>用户需要点击确认才能关闭</Checkbox>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="summary"
            label="摘要"
          >
            <Input placeholder="公告摘要，可选" />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Button onClick={() => setAnnouncementModalVisible(false)} style={{ marginRight: 8 }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit">
              发布
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="公告详情"
        open={announcementDetailVisible}
        onCancel={() => setAnnouncementDetailVisible(false)}
        footer={null}
        width={700}
      >
        {currentAnnouncement && (
          <div>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="公告编号" span={2}>
                {currentAnnouncement.announcementNo}
              </Descriptions.Item>
              <Descriptions.Item label="标题" span={2}>
                <strong style={{ fontSize: 16 }}>{currentAnnouncement.title}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="类型">
                <Tag color={announcementTypeColors[currentAnnouncement.announcementType]}>
                  {announcementTypeNames[currentAnnouncement.announcementType]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="优先级">
                <Tag color={priorityColors[currentAnnouncement.priority]}>
                  {priorityNames[currentAnnouncement.priority]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="发布时间" span={2}>
                {dayjs(currentAnnouncement.publishDate).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="阅读次数" span={2}>
                {currentAnnouncement.viewCount || 0} 次
              </Descriptions.Item>
              {currentAnnouncement.requireConfirmation && (
                <Descriptions.Item label="确认情况" span={2}>
                  {currentAnnouncement.confirmCount || 0} / {currentAnnouncement.totalTargetCount || '-'}
                </Descriptions.Item>
              )}
              <Descriptions.Item label="强制弹窗" span={1}>
                {currentAnnouncement.isPopup ? '是' : '否'}
              </Descriptions.Item>
              <Descriptions.Item label="状态" span={1}>
                {announcementStatusNames[currentAnnouncement.status]}
              </Descriptions.Item>
            </Descriptions>

            <Divider>公告内容</Divider>

            <Card bordered={false} style={{ background: '#fafafa' }}>
              <Paragraph style={{ whiteSpace: 'pre-wrap' }}>
                {currentAnnouncement.content}
              </Paragraph>
            </Card>

            {currentAnnouncement.author && (
              <div style={{ marginTop: 16, textAlign: 'right', color: '#999', fontSize: 12 }}>
                发布人: {currentAnnouncement.author.name}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        title="反馈详情"
        open={feedbackDetailVisible}
        onCancel={() => setFeedbackDetailVisible(false)}
        footer={null}
        width={700}
      >
        {currentFeedback && (
          <div>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="反馈编号" span={2}>
                {currentFeedback.feedbackNo}
              </Descriptions.Item>
              <Descriptions.Item label="标题" span={2}>
                <strong style={{ fontSize: 16 }}>{currentFeedback.title}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="类型">
                <Tag color={feedbackTypeColors[currentFeedback.feedbackType]}>
                  {feedbackTypeNames[currentFeedback.feedbackType]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="优先级">
                <Tag color={priorityColors[currentFeedback.priority]}>
                  {priorityNames[currentFeedback.priority]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="租户" span={2}>
                {currentFeedback.feedbackTenant?.companyName}
              </Descriptions.Item>
              <Descriptions.Item label="联系人" span={1}>
                {currentFeedback.contactPerson || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="联系电话" span={1}>
                {currentFeedback.contactPhone || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="处理人" span={1}>
                {currentFeedback.assignee?.name || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="状态" span={1}>
                <Tag color={feedbackStatusColors[currentFeedback.status]}>
                  {feedbackStatusNames[currentFeedback.status]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="创建时间" span={2}>
                {dayjs(currentFeedback.createdAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
            </Descriptions>

            <Divider>反馈内容</Divider>

            <Card bordered={false} style={{ background: '#fafafa' }}>
              <Paragraph style={{ whiteSpace: 'pre-wrap' }}>
                {currentFeedback.content}
              </Paragraph>
            </Card>

            {isProperty && (currentFeedback.status === 'pending' || currentFeedback.status === 'assigned' || currentFeedback.status === 'processing') && (
              <>
                <Divider>回复</Divider>
                <Form
                  form={replyForm}
                  layout="vertical"
                  onFinish={handleReplyFeedback}
                >
                  <Form.Item
                    name="content"
                    label="回复内容"
                    rules={[{ required: true, message: '请输入回复内容' }]}
                  >
                    <TextArea rows={4} placeholder="请输入回复内容" />
                  </Form.Item>
                  <Form.Item
                    name="resolve"
                    label="同时标记为已解决"
                    valuePropName="checked"
                    initialValue={false}
                  >
                    <Checkbox>标记为已解决</Checkbox>
                  </Form.Item>
                  <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
                    <Button type="primary" htmlType="submit">
                      发送回复
                    </Button>
                  </Form.Item>
                </Form>
              </>
            )}
          </div>
        )}
      </Modal>

      <Modal
        title="欠款催缴"
        open={arrearsModalVisible}
        onCancel={() => setArrearsModalVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setArrearsModalVisible(false)}>
            取消
          </Button>,
          <Button key="submit" type="primary" onClick={handleSendArrearsNotification}>
            发送催缴通知
          </Button>
        ]}
        width={800}
      >
        <Alert
          message="选择需要催缴的账单，系统将自动发送短信、邮件和App推送通知"
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />
        
        <Table
          rowSelection={{
            selectedRowKeys: selectedArrearsBills,
            onChange: (keys) => setSelectedArrearsBills(keys as number[])
          }}
          columns={[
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
              title: '账期',
              dataIndex: 'billPeriod',
              key: 'billPeriod'
            },
            {
              title: '金额',
              dataIndex: 'amount',
              key: 'amount',
              render: (v: number) => `¥${v?.toLocaleString() || 0}`
            },
            {
              title: '未付',
              dataIndex: 'unpaidAmount',
              key: 'unpaidAmount',
              render: (v: number) => (
                <span style={{ color: '#f5222d', fontWeight: 'bold' }}>
                  ¥{v?.toLocaleString() || 0}
                </span>
              )
            },
            {
              title: '到期日期',
              dataIndex: 'dueDate',
              key: 'dueDate'
            }
          ]}
          dataSource={arrearsBills}
          rowKey="id"
          pagination={false}
          size="small"
        />
        
        <div style={{ marginTop: 16, color: '#666', fontSize: 12 }}>
          已选择 <strong style={{ color: '#1890ff' }}>{selectedArrearsBills.length}</strong> 条账单
        </div>
      </Modal>
    </div>
  );
};

export default AnnouncementPage;
