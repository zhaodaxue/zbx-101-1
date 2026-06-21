import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Input,
  InputNumber,
  DatePicker,
  Select,
  Tag,
  message,
  Row,
  Col,
  Statistic,
  Card,
} from 'antd';
import { PlusOutlined, CheckCircleOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { useAuthStore } from '../store/useAuthStore';
import {
  TrainingRecord,
  Apprenticeship,
  CreateTrainingRecordRequest,
  RecordStatus,
  Role,
  BusinessRules,
} from '../types';
import api from '../services/api';
import {
  getSkillCategoryLabel,
  getRecordStatusLabel,
  RecordStatusColors,
  getRoleLabel,
} from '../utils/enumLabels';
import dayjs, { Dayjs } from 'dayjs';

const { Option } = Select;

const TrainingRecords: React.FC = () => {
  const { user } = useAuthStore();
  const [records, setRecords] = useState<TrainingRecord[]>([]);
  const [apprenticeships, setApprenticeships] = useState<Apprenticeship[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [businessRules, setBusinessRules] = useState<BusinessRules | null>(null);
  const [stats, setStats] = useState({ total: 0, verified: 0, pending: 0, totalMinutes: 0 });
  const [form] = Form.useForm();

  useEffect(() => {
    fetchData();
    fetchConfig();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [recordsRes, apprenticeshipsRes] = await Promise.all([
        api.get<TrainingRecord[]>('/training'),
        api.get<Apprenticeship[]>('/apprenticeships'),
      ]);

      setRecords(recordsRes.data);
      setApprenticeships(apprenticeshipsRes.data);

      const verified = recordsRes.data.filter(r => r.status === RecordStatus.VERIFIED).length;
      const pending = recordsRes.data.filter(r => r.status === RecordStatus.SUBMITTED).length;
      const totalMinutes = recordsRes.data.reduce((sum, r) => sum + r.durationMinutes, 0);

      setStats({
        total: recordsRes.data.length,
        verified,
        pending,
        totalMinutes: Math.round(totalMinutes / 60),
      });
    } catch (error) {
      console.error('获取数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchConfig = async () => {
    try {
      const response = await api.get<BusinessRules>('/config/business-rules');
      setBusinessRules(response.data);
    } catch (error) {
      console.error('获取配置失败:', error);
    }
  };

  const canAddRecord = user?.role === Role.INHERITOR || user?.role === Role.APPRENTICE;

  const getAvailableApprenticeships = () => {
    if (user?.role === Role.INHERITOR) {
      return apprenticeships.filter(a => a.inheritorId === user.userId);
    }
    if (user?.role === Role.APPRENTICE) {
      return apprenticeships.filter(a => a.apprenticeName === user.name);
    }
    return apprenticeships;
  };

  const handleCreate = () => {
    form.resetFields();
    form.setFieldsValue({
      date: dayjs(),
    });
    setModalVisible(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      const data: CreateTrainingRecordRequest = {
        apprenticeshipId: values.apprenticeshipId,
        date: values.date.format('YYYY-MM-DD'),
        durationMinutes: values.durationMinutes,
        witnessName: values.witnessName,
      };
      await api.post('/training', data);
      message.success('学时记录提交成功');
      setModalVisible(false);
      fetchData();
    } catch (error) {
      console.error('提交学时记录失败:', error);
    }
  };

  const handleVerify = async (record: TrainingRecord) => {
    try {
      await api.post(`/training/${record.id}/verify`);
      message.success('核实成功');
      fetchData();
    } catch (error) {
      console.error('核实失败:', error);
    }
  };

  const columns = [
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
      sorter: (a: TrainingRecord, b: TrainingRecord) =>
        dayjs(a.date).valueOf() - dayjs(b.date).valueOf(),
    },
    {
      title: '时长',
      dataIndex: 'durationMinutes',
      key: 'durationMinutes',
      render: (val: number) => `${val} 分钟`,
      sorter: (a: TrainingRecord, b: TrainingRecord) =>
        a.durationMinutes - b.durationMinutes,
    },
    {
      title: '见证人',
      dataIndex: 'witnessName',
      key: 'witnessName',
    },
    {
      title: '填报人',
      key: 'submitter',
      render: (_: any, record: TrainingRecord) => (
        <div>
          <div>{record.submitter?.name}</div>
          <div style={{ fontSize: 12, color: '#8c8c8c' }}>
            {getRoleLabel(record.submitter?.role as Role)}
          </div>
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (val: string) => (
        <Tag color={RecordStatusColors[val as RecordStatus]}>
          {getRecordStatusLabel(val as RecordStatus)}
        </Tag>
      ),
    },
    {
      title: '提交时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val: string) => dayjs(val).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: TrainingRecord) => (
        <Space>
          {user?.role === Role.LIBRARIAN && record.status === RecordStatus.SUBMITTED && (
            <Button
              type="link"
              icon={<CheckCircleOutlined />}
              onClick={() => handleVerify(record)}
            >
              核实
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">学时记录管理</h2>
        {canAddRecord && (
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
            填报学时
          </Button>
        )}
      </div>

      {businessRules && (
        <div style={{ marginBottom: 16, padding: 12, background: '#fff7e6', borderRadius: 4 }}>
          <strong>业务规则提醒：</strong>
          单次实操 {businessRules.minSessionMinutes}-{businessRules.maxSessionMinutes} 分钟，
          单日累计不超过 {businessRules.maxDailyMinutes} 分钟，
          见证人不得与师徒任一方同名
        </div>
      )}

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="总记录数"
              value={stats.total}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="已核实"
              value={stats.verified}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="待核实"
              value={stats.pending}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic
              title="累计学时"
              value={stats.totalMinutes}
              suffix="小时"
            />
          </Card>
        </Col>
      </Row>

      <Table
        columns={columns}
        dataSource={records}
        rowKey="id"
        loading={loading}
      />

      <Modal
        title="填报实操学时"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="apprenticeshipId"
            label="师徒关系"
            rules={[{ required: true, message: '请选择师徒关系' }]}
          >
            <Select placeholder="请选择师徒关系">
              {getAvailableApprenticeships().map((a) => (
                <Option key={a.id} value={a.id}>
                  {a.inheritor.name} - {a.apprenticeName} ({getSkillCategoryLabel(a.skillCategory)})
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="date"
            label="实操日期"
            rules={[{ required: true, message: '请选择日期' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="durationMinutes"
            label="实操时长（分钟）"
            rules={[
              { required: true, message: '请输入时长' },
              {
                type: 'number',
                min: businessRules?.minSessionMinutes || 30,
                max: businessRules?.maxSessionMinutes || 240,
                message: `时长必须在 ${businessRules?.minSessionMinutes || 30}-${businessRules?.maxSessionMinutes || 240} 分钟之间`,
              },
            ]}
          >
            <InputNumber
              style={{ width: '100%' }}
              min={businessRules?.minSessionMinutes || 30}
              max={businessRules?.maxSessionMinutes || 240}
              step={30}
              placeholder={`${businessRules?.minSessionMinutes || 30}-${businessRules?.maxSessionMinutes || 240} 分钟`}
            />
          </Form.Item>

          <Form.Item
            name="witnessName"
            label="现场见证人"
            rules={[
              { required: true, message: '请输入见证人姓名' },
              { min: 2, message: '姓名至少2个字符' },
            ]}
            extra="见证人不得与师徒任一方同名"
          >
            <Input placeholder="请输入见证人姓名" />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">提交</Button>
              <Button onClick={() => setModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default TrainingRecords;
