import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, Space } from 'antd';
import {
  TeamOutlined,
  FileTextOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../store/useAuthStore';
import { Role, PlanStatus, RecordStatus, Apprenticeship, ApprenticeshipPlan } from '../types';
import api from '../services/api';
import { getSkillCategoryLabel, getPlanStatusLabel, PlanStatusColors } from '../utils/enumLabels';
import dayjs from 'dayjs';

const Dashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    plans: 0,
    approvedPlans: 0,
    apprenticeships: 0,
    trainingRecords: 0,
    totalHours: 0,
  });
  const [recentPlans, setRecentPlans] = useState<ApprenticeshipPlan[]>([]);
  const [recentRecords, setRecentRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [plansRes, apprenticeshipsRes, trainingRes] = await Promise.all([
        api.get<ApprenticeshipPlan[]>('/plans'),
        api.get<Apprenticeship[]>('/apprenticeships'),
        api.get<any[]>('/training'),
      ]);

      const plans = plansRes.data;
      const apprenticeships = apprenticeshipsRes.data;
      const records = trainingRes.data;

      const approvedPlans = plans.filter((p) => p.status === PlanStatus.APPROVED).length;
      const totalMinutes = records.reduce((sum, r) => sum + r.durationMinutes, 0);

      setStats({
        plans: plans.length,
        approvedPlans,
        apprenticeships: apprenticeships.length,
        trainingRecords: records.length,
        totalHours: Math.round(totalMinutes / 60),
      });

      setRecentPlans(plans.slice(0, 5));
      setRecentRecords(records.slice(0, 5));
    } catch (error) {
      console.error('获取首页数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const planColumns = [
    {
      title: '徒弟姓名',
      dataIndex: 'apprenticeName',
      key: 'apprenticeName',
    },
    {
      title: '技艺门类',
      dataIndex: 'skillCategory',
      key: 'skillCategory',
      render: (val: string) => getSkillCategoryLabel(val as any),
    },
    {
      title: '计划学时',
      dataIndex: 'plannedHours',
      key: 'plannedHours',
      render: (val: number) => `${val} 小时`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (val: string) => (
        <Tag color={PlanStatusColors[val as PlanStatus]}>
          {getPlanStatusLabel(val as PlanStatus)}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val: string) => dayjs(val).format('YYYY-MM-DD'),
    },
  ];

  const recordColumns = [
    {
      title: '传承人',
      dataIndex: ['apprenticeship', 'inheritor', 'name'],
      key: 'inheritor',
    },
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      render: (val: string) => dayjs(val).format('YYYY-MM-DD'),
    },
    {
      title: '时长',
      dataIndex: 'durationMinutes',
      key: 'durationMinutes',
      render: (val: number) => `${val} 分钟`,
    },
    {
      title: '见证人',
      dataIndex: 'witnessName',
      key: 'witnessName',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (val: string) => (
        <Tag color={val === RecordStatus.VERIFIED ? 'green' : 'orange'}>
          {val === RecordStatus.VERIFIED ? '已核实' : '已提交'}
        </Tag>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">
          欢迎回来，{user?.name}
          <span style={{ fontSize: 14, color: '#8c8c8c', marginLeft: 12 }}>
            {user?.role === Role.INHERITOR && '传承人'}
            {user?.role === Role.APPRENTICE && '徒弟'}
            {user?.role === Role.LIBRARIAN && '馆员'}
          </span>
        </h2>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="带徒计划"
              value={stats.plans}
              prefix={<FileTextOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="已通过计划"
              value={stats.approvedPlans}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="师徒关系"
              value={stats.apprenticeships}
              prefix={<TeamOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="累计学时"
              value={stats.totalHours}
              suffix="小时"
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#fa8c16' }}
            />
            <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 8 }}>
              共 {stats.trainingRecords} 条记录
            </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title="最近带徒计划"
            extra={<a href="#/plans">查看全部</a>}
          >
            <Table
              columns={planColumns}
              dataSource={recentPlans}
              rowKey="id"
              pagination={false}
              loading={loading}
              size="small"
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title="最近学时记录"
            extra={<a href="#/training">查看全部</a>}
          >
            <Table
              columns={recordColumns}
              dataSource={recentRecords}
              rowKey="id"
              pagination={false}
              loading={loading}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
