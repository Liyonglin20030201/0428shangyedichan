import React, { useState } from 'react';
import { Layout, Menu, Dropdown, Avatar, Button, theme, Space, Typography } from 'antd';
import {
  DashboardOutlined,
  BuildOutlined,
  FileTextOutlined,
  MoneyCollectOutlined,
  ToolOutlined,
  UserOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
  SettingOutlined,
  CarOutlined,
  ThunderboltOutlined,
  BellOutlined
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store';
import { User } from '@/types';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const roleMap: Record<string, string> = {
  admin: '管理员',
  finance: '财务',
  property: '物业运营',
  tenant: '租户'
};

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { token: { colorBgContainer } } = theme.useToken();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const getMenuItems = () => {
    if (user?.role === 'tenant') {
      return [
        {
          key: '/dashboard',
          icon: <DashboardOutlined />,
          label: '我的首页'
        },
        {
          key: '/announcements',
          icon: <BellOutlined />,
          label: '消息中心'
        }
      ];
    }

    const items = [
      {
        key: '/dashboard',
        icon: <DashboardOutlined />,
        label: '仪表盘'
      },
      {
        key: '/assets',
        icon: <BuildOutlined />,
        label: '资产管理'
      },
      {
        key: '/leases',
        icon: <FileTextOutlined />,
        label: '租赁管理'
      },
      {
        key: '/finance',
        icon: <MoneyCollectOutlined />,
        label: '财务管理'
      },
      {
        key: '/work-orders',
        icon: <ToolOutlined />,
        label: '工单管理'
      },
      {
        key: '/parking',
        icon: <CarOutlined />,
        label: '停车管理'
      },
      {
        key: '/energy',
        icon: <ThunderboltOutlined />,
        label: '能耗管理'
      },
      {
        key: '/announcements',
        icon: <BellOutlined />,
        label: '公告沟通'
      }
    ];

    if (user?.role === 'admin') {
      items.push({
        key: '/users',
        icon: <UserOutlined />,
        label: '用户管理'
      });
    }

    return items;
  };

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userMenu = {
    items: [
      {
        key: '1',
        icon: <UserOutlined />,
        label: '个人信息'
      },
      {
        key: '2',
        icon: <SettingOutlined />,
        label: '修改密码',
        onClick: () => navigate('/settings')
      },
      {
        type: 'divider'
      },
      {
        key: '3',
        icon: <LogoutOutlined />,
        label: '退出登录',
        onClick: handleLogout
      }
    ]
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        trigger={null} 
        collapsible 
        collapsed={collapsed}
        theme="dark"
      >
        <div style={{
          height: 64,
          margin: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden'
        }}>
          <div style={{
            fontSize: collapsed ? 20 : 18,
            fontWeight: 'bold',
            color: '#fff',
            whiteSpace: 'nowrap'
          }}>
            {collapsed ? 'CR' : '商业地产管理系统'}
          </div>
        </div>
        
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={getMenuItems()}
          onClick={handleMenuClick}
        />
      </Sider>
      
      <Layout>
        <Header style={{ padding: '0 16px', background: colorBgContainer }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '100%' }}>
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              style={{ fontSize: '16px', width: 64, height: 64 }}
            />
            
            <Dropdown menu={userMenu}>
              <Space style={{ cursor: 'pointer' }}>
                <Avatar size={32} icon={<UserOutlined />} />
                <div style={{ lineHeight: '32px' }}>
                  <Text strong>{user?.name}</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {roleMap[user?.role || 'property']}
                  </Text>
                </div>
              </Space>
            </Dropdown>
          </div>
        </Header>
        
        <Content style={{ margin: '24px 16px', padding: 24, minHeight: 280, background: colorBgContainer }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
