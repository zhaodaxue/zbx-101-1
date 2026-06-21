import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Space,
  Tag,
  message,
  Modal,
  Select,
  Statistic,
  Row,
  Col,
  Card,
  Progress,
} from 'antd';
import {
  FolderOpenOutlined,
  FileTextOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  LockOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import {
  YearlyArchive,
  ArchiveStatus,
  SkillCategoryConfig,
} from '../types';
import api from '../services/api';
import { getArchiveStatusLabel, ArchiveStatusColors } from '../utils/enumLabels';
import dayjs from 'dayjs';

const { Option } = Select;

const Archive: React.FC = () => {
  const navigate = useNavigate();
  const [archives, setArchives] = useState<YearlyArchive[]>([]);
  const [loading, setLoading] = useState(false);
  const [generateVisible, setGenerateVisible] = useState(false);
  const [archiveVisible, setArchiveVisible] = useState(false);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [generating, setGenerating] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [skillCategories, setSkillCategories] = useState<SkillCategoryConfig[]>([]);

  useEffect(() => {
    fetchData();
    fetchConfig();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get<YearlyArchive[]>('/archive');
      setArchives(response.data);
    } catch (error) {
      console.error('获取归档列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchConfig = async () => {
    try {
      const response = await api.get<SkillCategoryConfig[]>('/config/skill-categories');
      setSkillCategories(response.data);
    } catch (error) {
      console.error('获取配置失败:', error);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await api.post('/archive/generate', { year: selectedYear });
      message.success(`已生成 ${selectedYear} 年度审核汇总`);
      setGenerateVisible(false);
      fetchData();
    } catch (error) {
      console.error('生成审核汇总失败:', error);
    } finally {
      setGenerating(false);
    }
  };

  const handleArchive = async () => {
    Modal.confirm({
      title: '确认归档',
      icon: <WarningOutlined />,
      content: (
        <div>
          <p>您确定要归档 {selectedYear} 年度的数据吗？</p>
          <p style={{ color: '#fa8c16' }}>
            <strong>注意：归档后该年度所有数据将变为只读，无法再修改！</strong>
          </p>
        </div>
      ),
      okText: '确认归档',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        setArchiving(true);
        try {
          await api.post('/archive/archive', { year: selectedYear });
          message.success(`${selectedYear} 年度归档完成`);
          setArchiveVisible(false);
          fetchData();
        } catch (error) {
          console.error('归档失败:', error);
        } finally {
          setArchiving(false);
        }
      },
    });
  };

  const handleView = (year: number) => {
    navigate(`/archive/${year}`);
  };

  const columns = [
    {
      title: '年度',
      dataIndex: 'year',
      key: 'year',
      render: (val: number) => `${val} 年度`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (val: string) => (
        <Tag color={ArchiveStatusColors[val as ArchiveStatus]}>
          {val === ArchiveStatus.ARCHIVED && <LockOutlined style={{ marginRight: 4 }} />}
          {getArchiveStatusLabel(val as ArchiveStatus)}
        </Tag>
      ),
    },
    {
      title: '审核记录数',
      dataIndex: ['_count', 'reviews'],
      key: 'reviewCount',
      render: (val: number) => `${val} 条`,
    },
    {
      title: '达标数',
      dataIndex: 'qualifiedCount',
      key: 'qualifiedCount',
      render: (val: number = 0, record: YearlyArchive) => {
        const total = record._count?.reviews || 0;
        const percent = total > 0 ? Math.round((val / total) * 100) : 0;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>{val} / {total}</span>
            <Progress percent={percent} size="small" style={{ width: 100 }} />
          </div>
        );
      },
    },
    {
      title: '归档时间',
      dataIndex: 'archivedAt',
      key: 'archivedAt',
      render: (val?: string) => val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-',
    },
    {
      title: '归档人',
      dataIndex: ['archivist', 'name'],
      key: 'archivist',
      render: (val?: string) => val || '-',
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: YearlyArchive) => (
        <Space>
          <Button
            type="link"
            onClick={() => handleView(record.year)}
          >
            查看详情
          </Button>
          {record.status === ArchiveStatus.OPEN && (
            <>
              <Button
                type="link"
                icon={<FileTextOutlined />}
                onClick={() => {
                  setSelectedYear(record.year);
                  setGenerateVisible(true);
                }}
              >
                生成汇总
              </Button>
              {record._count?.reviews > 0 && (
                <Button
                  type="link"
                  danger
                  icon={<LockOutlined />}
                  onClick={() => {
                    setSelectedYear(record.year);
                    handleArchive();
                  }}
                >
                  归档
                </Button>
              )}
            </>
          )}
        </Space>
      ),
    },
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">年度归档管理</h2>
        <Space>
          <Button icon={<FileTextOutlined />} onClick={() => setGenerateVisible(true)}>
            生成审核汇总
          </Button>
        </Space>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} md={8}>
          <Card>
            <Statistic
              title="技艺门类"
              value={skillCategories.length}
              prefix={<FolderOpenOutlined />}
            />
            <div style={{ marginTop: 8, fontSize: 12, color: '#8c8c8c' }}>
              {skillCategories.map(cat => (
                <Tag key={cat.code}>{cat.name}: {cat.requiredHoursPerYear}小时</Tag>
              ))}
            </div>
          </Card>
        </Col>
        <Col xs={12} md={8}>
          <Card>
            <Statistic
              title="已归档年度"
              value={archives.filter(a => a.status === ArchiveStatus.ARCHIVED).length}
              valueStyle={{ color: '#722ed1' }}
              prefix={<LockOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} md={8}>
          <Card>
            <Statistic
              title="开放年度"
              value={archives.filter(a => a.status === ArchiveStatus.OPEN).length}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Table
        columns={columns}
        dataSource={archives}
        rowKey="id"
        loading={loading}
      />

      <Modal
        title="生成年度审核汇总"
        open={generateVisible}
        onCancel={() => setGenerateVisible(false)}
        onOk={handleGenerate}
        confirmLoading={generating}
        okText="生成"
      >
        <div style={{ marginBottom: 16 }}>
          <label>选择年度：</label>
          <Select
            style={{ width: 200, marginLeft: 12 }}
            value={selectedYear}
            onChange={setSelectedYear}
          >
            {years.map(year => (
              <Option key={year} value={year}>{year} 年</Option>
            ))}
          </Select>
        </div>
        <p style={{ color: '#8c8c8c' }}>
          系统将自动汇总该年度所有师徒关系的学时完成情况，并与年度达标学时对比。
        </p>
      </Modal>
    </div>
  );
};

export default Archive;
