import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Select,
  Input,
  Tag,
  message,
  Drawer,
  Descriptions,
} from 'antd';
import { CheckOutlined, CloseOutlined, EyeOutlined } from '@ant-design/icons';
import {
  ApprenticeshipPlan,
  PlanStatus,
  ReviewPlanRequest,
} from '../types';
import api from '../services/api';
import { getSkillCategoryLabel, getPlanStatusLabel, PlanStatusColors } from '../utils/enumLabels';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;

const PlanReview: React.FC = () => {
  const [plans, setPlans] = useState<ApprenticeshipPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<ApprenticeshipPlan | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get<ApprenticeshipPlan[]>('/plans?status=PENDING');
      setPlans(response.data);
    } catch (error) {
      console.error('获取待审核计划失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleView = (plan: ApprenticeshipPlan) => {
    setSelectedPlan(plan);
    setDrawerVisible(true);
  };

  const handleReview = (plan: ApprenticeshipPlan, status: PlanStatus.APPROVED | PlanStatus.REJECTED) => {
    setSelectedPlan(plan);
    form.resetFields();
    form.setFieldsValue({ status });
    setModalVisible(true);
  };

  const handleSubmit = async (values: ReviewPlanRequest) => {
    if (!selectedPlan) return;
    try {
      await api.post(`/plans/${selectedPlan.id}/review`, values);
      message.success('审核成功');
      setModalVisible(false);
      fetchData();
    } catch (error) {
      console.error('审核失败:', error);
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
      title: '提交时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val: string) => dayjs(val).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: ApprenticeshipPlan) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleView(record)}
          >
            查看
          </Button>
          <Button
            type="link"
            icon={<CheckOutlined />}
            onClick={() => handleReview(record, PlanStatus.APPROVED)}
          >
            通过
          </Button>
          <Button
            type="link"
            danger
            icon={<CloseOutlined />}
            onClick={() => handleReview(record, PlanStatus.REJECTED)}
          >
            拒绝
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h2 className="page-title">带徒计划审核</h2>
      </div>

      <Table
        columns={columns}
        dataSource={plans}
        rowKey="id"
        loading={loading}
        locale={{ emptyText: '暂无待审核计划' }}
      />

      <Modal
        title="审核带徒计划"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
      >
        {selectedPlan && (
          <div style={{ marginBottom: 16 }}>
            <Descriptions size="small" column={1} bordered>
              <Descriptions.Item label="传承人">{selectedPlan.inheritor.name}</Descriptions.Item>
              <Descriptions.Item label="徒弟">{selectedPlan.apprenticeName}</Descriptions.Item>
              <Descriptions.Item label="技艺">{getSkillCategoryLabel(selectedPlan.skillCategory)}</Descriptions.Item>
              <Descriptions.Item label="计划学时">{selectedPlan.plannedHours} 小时</Descriptions.Item>
              <Descriptions.Item label="年度">{selectedPlan.year} 年</Descriptions.Item>
            </Descriptions>
          </div>
        )}
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="status"
            label="审核结果"
            rules={[{ required: true, message: '请选择审核结果' }]}
          >
            <Select>
              <Option value={PlanStatus.APPROVED}>通过</Option>
              <Option value={PlanStatus.REJECTED}>拒绝</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="reviewComment"
            label="审核意见"
          >
            <TextArea rows={3} placeholder="请输入审核意见（可选）" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">确认</Button>
              <Button onClick={() => setModalVisible(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="计划详情"
        placement="right"
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        width={500}
      >
        {selectedPlan && (
          <Descriptions column={1} bordered>
            <Descriptions.Item label="传承人">{selectedPlan.inheritor.name}</Descriptions.Item>
            <Descriptions.Item label="徒弟姓名">{selectedPlan.apprenticeName}</Descriptions.Item>
            <Descriptions.Item label="技艺门类">{getSkillCategoryLabel(selectedPlan.skillCategory)}</Descriptions.Item>
            <Descriptions.Item label="计划学时">{selectedPlan.plannedHours} 小时</Descriptions.Item>
            <Descriptions.Item label="年度">{selectedPlan.year} 年</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={PlanStatusColors[selectedPlan.status]}>
                {getPlanStatusLabel(selectedPlan.status)}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="提交时间">
              {dayjs(selectedPlan.createdAt).format('YYYY-MM-DD HH:mm')}
            </Descriptions.Item>
            {selectedPlan.reviewComment && (
              <Descriptions.Item label="审核意见">{selectedPlan.reviewComment}</Descriptions.Item>
            )}
            {selectedPlan.reviewedAt && (
              <Descriptions.Item label="审核时间">
                {dayjs(selectedPlan.reviewedAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
};

export default PlanReview;
