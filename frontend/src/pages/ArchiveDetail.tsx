import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Space,
  Tag,
  Card,
  Statistic,
  Row,
  Col,
  Descriptions,
  Breadcrumb,
} from 'antd';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import {
  YearlyArchive,
  YearlyReview,
  ArchiveStatus,
} from '../types';
import api from '../services/api';
import { getSkillCategoryLabel, getArchiveStatusLabel, ArchiveStatusColors } from '../utils/enumLabels';
import dayjs from 'dayjs';

const ArchiveDetail: React.FC = () => {
  const navigate = useNavigate();
  const { year } = useParams<{ year: string }>();
  const [archive, setArchive] = useState<YearlyArchive | null>(null);
  const [reviews, setReviews] = useState<YearlyReview[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (year) {
      fetchData();
    }
  }, [year]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get<YearlyArchive>(`/archive/${year}`);
      setArchive(response.data);
      setReviews(response.data.reviews || []);
    } catch (error) {
      console.error('获取归档详情失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    total: reviews.length,
    qualified: reviews.filter(r => r.isQualified).length,
    unqualified: reviews.filter(r => !r.isQualified).length,
    totalPlannedHours: reviews.reduce((sum, r) => sum + r.plannedHours, 0),
    totalActualHours: reviews.reduce((sum, r) => sum + r.actualHours, 0),
    totalRequiredHours: reviews.reduce((sum, r) => sum + r.requiredHours, 0),
  };

  const columns = [
    {
      title: '传承人',
      dataIndex: 'inheritorName',
      key: 'inheritorName',
      render: (val: string) => (
        <Space>
          <UserOutlined />
          {val}
        </Space>
      ),
    },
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
      title: '实际完成',
      dataIndex: 'actualHours',
      key: 'actualHours',
      render: (val: number) => (
        <span style={{ fontWeight: 500 }}>{val} 小时</span>
      ),
    },
    {
      title: '达标要求',
      dataIndex: 'requiredHours',
      key: 'requiredHours',
      render: (val: number) => `${val} 小时`,
    },
    {
      title: '完成率',
      key: 'completionRate',
      render: (_: any, record: YearlyReview) => {
        const rate = record.requiredHours > 0
          ? Math.round((record.actualHours / record.requiredHours) * 100)
          : 0;
        return (
          <span style={{
            color: rate >= 100 ? '#52c41a' : rate >= 80 ? '#fa8c16' : '#ff4d4f',
            fontWeight: 500,
          }}>
            {rate}%
          </span>
        );
      },
    },
    {
      title: '是否达标',
      dataIndex: 'isQualified',
      key: 'isQualified',
      render: (val: boolean) => (
        <Tag color={val ? 'success' : 'error'} icon={val ? <CheckCircleOutlined /> : <CloseCircleOutlined />}>
          {val ? '达标' : '未达标'}
        </Tag>
      ),
    },
  ];

  if (!archive) {
    return null;
  }

  return (
    <div className="page-container">
      <Breadcrumb style={{ marginBottom: 16 }}>
        <Breadcrumb.Item>
          <Button type="link" onClick={() => navigate('/archive')}>
            年度归档管理
          </Button>
        </Breadcrumb.Item>
        <Breadcrumb.Item>{year} 年度归档详情</Breadcrumb.Item>
      </Breadcrumb>

      <div className="page-header">
        <h2 className="page-title">
          {year} 年度归档详情
          <Tag color={ArchiveStatusColors[archive.status]} style={{ marginLeft: 12 }}>
            {getArchiveStatusLabel(archive.status)}
          </Tag>
        </h2>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/archive')}>
          返回列表
        </Button>
      </div>

      <Card style={{ marginBottom: 24 }}>
        <Descriptions column={4} bordered size="small">
          <Descriptions.Item label="年度">{archive.year} 年</Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color={ArchiveStatusColors[archive.status]}>
              {getArchiveStatusLabel(archive.status)}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="归档时间">
            {archive.archivedAt ? dayjs(archive.archivedAt).format('YYYY-MM-DD HH:mm') : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="归档人">{archive.archivist?.name || '-'}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="总记录数"
              value={stats.total}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="达标数"
              value={stats.qualified}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="未达标数"
              value={stats.unqualified}
              valueStyle={{ color: '#ff4d4f' }}
              prefix={<CloseCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card>
            <Statistic
              title="达标率"
              value={stats.total > 0 ? Math.round((stats.qualified / stats.total) * 100) : 0}
              suffix="%"
              valueStyle={{
                color: stats.total > 0 && stats.qualified / stats.total >= 0.8 ? '#52c41a' : '#fa8c16',
              }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} md={8}>
          <Card size="small" title="计划总学时">
            <Statistic value={stats.totalPlannedHours} suffix="小时" />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" title="实际总学时">
            <Statistic value={stats.totalActualHours} suffix="小时" valueStyle={{ color: '#1890ff' }} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" title="应达标总学时">
            <Statistic value={stats.totalRequiredHours} suffix="小时" valueStyle={{ color: '#722ed1' }} />
          </Card>
        </Col>
      </Row>

      <Card title="年度审核明细">
        <Table
          columns={columns}
          dataSource={reviews}
          rowKey="id"
          loading={loading}
        />
      </Card>
    </div>
  );
};

export default ArchiveDetail;
