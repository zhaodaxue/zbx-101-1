import { Role, SkillCategory, PlanStatus, RecordStatus, ArchiveStatus } from '../types';

export const RoleLabels: Record<Role, string> = {
  [Role.INHERITOR]: '传承人',
  [Role.APPRENTICE]: '徒弟',
  [Role.LIBRARIAN]: '馆员',
};

export const SkillCategoryLabels: Record<SkillCategory, string> = {
  [SkillCategory.PAPER_CUTTING]: '剪纸',
  [SkillCategory.POTTERY]: '陶艺',
  [SkillCategory.Quyi]: '曲艺',
};

export const PlanStatusLabels: Record<PlanStatus, string> = {
  [PlanStatus.PENDING]: '待审核',
  [PlanStatus.APPROVED]: '已通过',
  [PlanStatus.REJECTED]: '已拒绝',
};

export const PlanStatusColors: Record<PlanStatus, string> = {
  [PlanStatus.PENDING]: 'orange',
  [PlanStatus.APPROVED]: 'green',
  [PlanStatus.REJECTED]: 'red',
};

export const RecordStatusLabels: Record<RecordStatus, string> = {
  [RecordStatus.SUBMITTED]: '已提交',
  [RecordStatus.VERIFIED]: '已核实',
};

export const RecordStatusColors: Record<RecordStatus, string> = {
  [RecordStatus.SUBMITTED]: 'orange',
  [RecordStatus.VERIFIED]: 'green',
};

export const ArchiveStatusLabels: Record<ArchiveStatus, string> = {
  [ArchiveStatus.OPEN]: '开放中',
  [ArchiveStatus.ARCHIVED]: '已归档',
};

export const ArchiveStatusColors: Record<ArchiveStatus, string> = {
  [ArchiveStatus.OPEN]: 'green',
  [ArchiveStatus.ARCHIVED]: 'default',
};

export const getRoleLabel = (role: Role): string => RoleLabels[role] || role;
export const getSkillCategoryLabel = (category: SkillCategory): string => SkillCategoryLabels[category] || category;
export const getPlanStatusLabel = (status: PlanStatus): string => PlanStatusLabels[status] || status;
export const getRecordStatusLabel = (status: RecordStatus): string => RecordStatusLabels[status] || status;
export const getArchiveStatusLabel = (status: ArchiveStatus): string => ArchiveStatusLabels[status] || status;
