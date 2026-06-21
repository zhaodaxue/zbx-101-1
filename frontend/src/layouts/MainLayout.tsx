import React, { useState, useEffect } from 'react';
import { Layout, Menu, Avatar, Dropdown, Space, Badge } from 'antd';
import {
  DashboardOutlined,
  FileTextOutlined,
  AuditOutlined,
  TeamOutlined,
  ClockCircleOutlined,
  FolderOpenOutlined,
  LogoutOutlined,
  UserOutlined,
  LockOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { Role } from '../types';
import { getRoleLabel } from '../utils/enumLabels';
import api from '../services/api';
import { ArchiveStatus } from '../types';

const { Header, Sider, Content } = Layout;

const MainLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);
  const [archivedYears, setArchivedYears] = useState<number[]>([]);

  useEffect(() => {
    fetchArchivedYears();
  }, []);

  const fetchArchivedYears = async () => {
    try {
      const response = await api.get('/archive');
      const years = response.data
        .filter((a: any) => a.status === ArchiveStatus.ARCHIVED)
        .map((a: any) => a.year);
      setArchivedYears(years);
    } catch (error) {
      console.error('获取归档年份失败:', error);
    }
  };

  const getMenuItems = () => {
    const items: any[] = [
      {
        key: '/dashboard',
        icon: <DashboardOutlined />,
        label: '首页概览',
      },
    ];

    if (user?.role === Role.INHERITOR) {
      items.push({
        key: '/plans',
        icon: <FileTextOutlined />,
        label: '带徒计划',
      });
    }

    if (user?.role === Role.LIBRARIAN) {
      items.push({
        key: '/plan-review',
        icon: <AuditOutlined />,
        label: '计划审核',
      });
    }

    items.push({
      key: '/apprenticeships',
      icon: <TeamOutlined />,
      label: '师徒关系',
    });

    items.push({
      key: '/training',
      icon: <ClockCircleOutlined />,
      label: '学时记录',
    });

    if (user?.role === Role.LIBRARIAN) {
      items.push({
        key: '/archive',
        icon: <FolderOpenOutlined />,
        label: '年度归档',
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

  const userMenu: any = {
    items: [
      {
        key: 'user-info',
        label: (
          <Space direction="vertical" size="small">
            <span>姓名：{user?.name}</span>
            <span>角色：{user && getRoleLabel(user.role)}</span>
          </Space>
        ),
        disabled: true,
      },
      { type: 'divider' as const },
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: '退出登录',
        onClick: handleLogout,
      },
    ],
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="dark"
        width={240}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(255, 255, 255, 0.1)',
            margin: 16,
            borderRadius: 4,
          }}
        >
          {!collapsed && (
            <span style={{ color: 'white', fontSize: 16, fontWeight: 600 }}>
              非遗带徒备案系统
            </span>
          )}
          {collapsed && <LockOutlined style={{ color: 'white', fontSize: 24 }} />}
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
        <Header
          style={{
            background: 'white',
            padding: '0 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontSize: 18, fontWeight: 500, color: '#262626' }}>
              非遗传承人带徒学时备案系统
            </span>
            {archivedYears.length > 0 && (
              <Badge
                count={`${archivedYears.join(', ')} 年度已归档`}
                style={{ backgroundColor: '#722ed1' }}
              />
            )}
          </div>

          <Dropdown menu={userMenu} placement="bottomRight">
            <Space style={{ cursor: 'pointer' }}>
              <Avatar icon={<UserOutlined />} />
              <span>{user?.name}</span>
            </Space>
          </Dropdown>
        </Header>

        <Content style={{ margin: 0, minHeight: 280 }}>
          {archivedYears.length > 0 && (
            <div className="archive-banner">
              <LockOutlined />
              <span>
                {archivedYears.join(', ')} 年度已归档，所有相关数据为只读状态
              </span>
            </div>
          )}
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
