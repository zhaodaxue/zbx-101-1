import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Space,
  Tag,
  Progress,
  Drawer,
  Descriptions,
  List,
} from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import { useAuthStore } from '../store/useAuthStore';
import {
  Apprenticeship,
  ArchiveStatus,
  SkillCategoryConfig,
} from '../types';
import api from '../services/api';
import { getSkillCategoryLabel, getArchiveStatusLabel, ArchiveStatusColors, getRecordStatusLabel, RecordStatusColors } from '../utils/enumLabels';
import dayjs from 'dayjs';

const Apprenticeships: React.FC = () => {
  const { user } = useAuthStore();
  const [apprenticeships, setApprenticeships] = useState<Apprenticeship[]>([]);
  const [loading, setLoading] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedApprenticeship, setSelectedApprenticeship] = useState<Apprenticeship | null>(null);
  const [skillCategories, setSkillCategories] = useState<SkillCategoryConfig[]>([]);

  useEffect(() => {
    fetchData();
    fetchConfig();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get<Apprenticeship[]>('/apprenticeships');
      setApprenticeships(response.data);
    } catch (error) {
      console.error('获取师徒关系失败:', error);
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

  const getRequiredHours = (category: string): number => {
    return skillCategories.find(c => c.code === category)?.requiredHoursPerYear || 0;
  };

  const handleView = async (apprenticeship: Apprenticeship) => {
    try {
      const response = await api.get<Apprenticeship>(`/apprenticeships/${apprenticeship.id}`);
      setSelectedApprenticeship(response.data);
      setDrawerVisible(true);
    } catch (error) {
      console.error('获取师徒关系详情失败:', error);
    }
  };

  const columns = [
    {
      title: '传承人',
      dataIndex: ['inheritor', 'name'],
      key: 'inheritor',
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
      title: '年度',
      dataIndex: 'year',
      key: 'year',
    },
    {
      title: '计划学时',
      dataIndex: 'plannedHours',
      key: 'plannedHours',
      render: (val: number) => `${val} 小时`,
    },
    {
      title: '完成进度',
      key: 'progress',
      render: (_: any, record: Apprenticeship) => {
        const required = getRequiredHours(record.skillCategory);
        const percent = required > 0 ? Math.min(100, Math.round((record.totalHours / required) * 100)) : 0;
        return (
          <div>
            <div style={{ marginBottom: 4, fontSize: 12 }}>
              {record.totalHours} / {required} 小时
            </div>
            <Progress
              percent={percent}
              size="small"
              status={percent >= 100 ? 'success' : 'active'}
            />
          </div>
        );
      },
    },
    {
      title: '记录数',
      dataIndex: ['_count', 'trainingRecords'],
      key: 'recordCount',
      render: (val: number) => `${val} 条`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (val: string) => (
        <Tag color={ArchiveStatusColors[val as ArchiveStatus]}>
          {getArchiveStatusLabel(val as ArchiveStatus)}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: Apprenticeship) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => handleView(record)}
        >
          详情
        </Button>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">师徒关系管理</h2>
      </div>

      <Table
        columns={columns}
        dataSource={apprenticeships}
        rowKey="id"
        loading={loading}
      />

      <Drawer
        title="师徒关系详情"
        placement="right"
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        width={600}
      >
        {selectedApprenticeship && (
          <>
            <Descriptions column={1} bordered style={{ marginBottom: 16 }}>
              <Descriptions.Item label="传承人">{selectedApprenticeship.inheritor.name}</Descriptions.Item>
              <Descriptions.Item label="徒弟姓名">{selectedApprenticeship.apprenticeName}</Descriptions.Item>
              <Descriptions.Item label="技艺门类">{getSkillCategoryLabel(selectedApprenticeship.skillCategory)}</Descriptions.Item>
              <Descriptions.Item label="年度">{selectedApprenticeship.year} 年</Descriptions.Item>
              <Descriptions.Item label="计划学时">{selectedApprenticeship.plannedHours} 小时</Descriptions.Item>
              <Descriptions.Item label="已完成学时">{selectedApprenticeship.totalHours} 小时 ({selectedApprenticeship.totalMinutes} 分钟)</Descriptions.Item>
              <Descriptions.Item label="记录条数">{selectedApprenticeship.trainingRecords?.length || 0} 条</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={ArchiveStatusColors[selectedApprenticeship.status]}>
                  {getArchiveStatusLabel(selectedApprenticeship.status)}
                </Tag>
              </Descriptions.Item>
            </Descriptions>

            <h4 style={{ marginBottom: 12 }}>学时记录</h4>
            <List
              dataSource={selectedApprenticeship.trainingRecords || []}
              locale={{ emptyText: '暂无学时记录' }}
              renderItem={(record) => (
                <List.Item key={record.id}>
                  <List.Item.Meta
                    title={
                      <Space>
                        <span>{dayjs(record.date).format('YYYY-MM-DD')}</span>
                        <Tag color={RecordStatusColors[record.status]}>
                          {getRecordStatusLabel(record.status)}
                        </Tag>
                      </Space>
                    }
                    description={
                      <div>
                        <div>时长：{record.durationMinutes} 分钟</div>
                        <div>见证人：{record.witnessName}</div>
                        <div>填报人：{record.submitter?.name}</div>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          </>
        )}
      </Drawer>
    </div>
  );
};

export default Apprenticeships;
