import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Input,
  Select,
  InputNumber,
  Tag,
  message,
  Popconfirm,
} from 'antd';
import { PlusOutlined, EditOutlined } from '@ant-design/icons';
import { useAuthStore } from '../store/useAuthStore';
import {
  ApprenticeshipPlan,
  SkillCategory,
  CreatePlanRequest,
  PlanStatus,
  SkillCategoryConfig,
  BusinessRules,
} from '../types';
import api from '../services/api';
import { getSkillCategoryLabel, getPlanStatusLabel, PlanStatusColors } from '../utils/enumLabels';
import dayjs from 'dayjs';

const { Option } = Select;

const Plans: React.FC = () => {
  const { user } = useAuthStore();
  const [plans, setPlans] = useState<ApprenticeshipPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingPlan, setEditingPlan] = useState<ApprenticeshipPlan | null>(null);
  const [skillCategories, setSkillCategories] = useState<SkillCategoryConfig[]>([]);
  const [businessRules, setBusinessRules] = useState<BusinessRules | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchData();
    fetchConfig();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get<ApprenticeshipPlan[]>('/plans');
      setPlans(response.data);
    } catch (error) {
      console.error('获取带徒计划失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchConfig = async () => {
    try {
      const [categoriesRes, rulesRes] = await Promise.all([
        api.get<SkillCategoryConfig[]>('/config/skill-categories'),
        api.get<BusinessRules>('/config/business-rules'),
      ]);
      setSkillCategories(categoriesRes.data);
      setBusinessRules(rulesRes.data);
    } catch (error) {
      console.error('获取配置失败:', error);
    }
  };

  const handleCreate = () => {
    setEditingPlan(null);
    form.resetFields();
    form.setFieldsValue({
      year: new Date().getFullYear(),
      skillCategory: user?.skillCategory,
    });
    setModalVisible(true);
  };

  const handleEdit = (plan: ApprenticeshipPlan) => {
    setEditingPlan(plan);
    form.setFieldsValue({
      apprenticeName: plan.apprenticeName,
      skillCategory: plan.skillCategory,
      plannedHours: plan.plannedHours,
      year: plan.year,
    });
    setModalVisible(true);
  };

  const handleSubmit = async (values: CreatePlanRequest) => {
    try {
      if (editingPlan) {
        await api.put(`/plans/${editingPlan.id}`, values);
        message.success('更新成功');
      } else {
        await api.post('/plans', values);
        message.success('创建成功');
      }
      setModalVisible(false);
      fetchData();
    } catch (error) {
      console.error('提交失败:', error);
    }
  };

  const columns = [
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
      title: '年度',
      dataIndex: 'year',
      key: 'year',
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
      title: '审核意见',
      dataIndex: 'reviewComment',
      key: 'reviewComment',
      render: (val?: string) => val || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val: string) => dayjs(val).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: ApprenticeshipPlan) => (
        <Space>
          {record.status === PlanStatus.PENDING && (
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            >
              编辑
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">带徒计划管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          新建带徒计划
        </Button>
      </div>

      {businessRules && (
        <div style={{ marginBottom: 16, padding: 12, background: '#f0f5ff', borderRadius: 4 }}>
          <strong>业务规则：</strong>
          单次实操时长 {businessRules.minSessionMinutes}-{businessRules.maxSessionMinutes} 分钟，
          同一徒弟单日累计不超过 {businessRules.maxDailyMinutes} 分钟
        </div>
      )}

      <Table
        columns={columns}
        dataSource={plans}
        rowKey="id"
        loading={loading}
      />

      <Modal
        title={editingPlan ? '编辑带徒计划' : '新建带徒计划'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="apprenticeName"
            label="徒弟姓名"
            rules={[{ required: true, message: '请输入徒弟姓名' }]}
          >
            <Input placeholder="请输入徒弟姓名" />
          </Form.Item>

          <Form.Item
            name="skillCategory"
            label="技艺门类"
            rules={[{ required: true, message: '请选择技艺门类' }]}
          >
            <Select placeholder="请选择技艺门类">
              {skillCategories.map((cat) => (
                <Option key={cat.code} value={cat.code}>
                  {cat.name}（年度达标：{cat.requiredHoursPerYear} 小时）
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="plannedHours"
            label="计划学时（小时）"
            rules={[
              { required: true, message: '请输入计划学时' },
              { type: 'number', min: 1, message: '计划学时必须大于0' },
            ]}
          >
            <InputNumber style={{ width: '100%' }} placeholder="请输入计划学时" />
          </Form.Item>

          <Form.Item
            name="year"
            label="年度"
            rules={[{ required: true, message: '请选择年度' }]}
          >
            <Select placeholder="请选择年度">
              {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map((year) => (
                <Option key={year} value={year}>
                  {year} 年
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                {editingPlan ? '更新' : '提交'}
              </Button>
              <Button onClick={() => setModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Plans;
