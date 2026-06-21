import { SkillCategory } from '@prisma/client';

export interface SkillCategoryConfig {
  name: string;
  code: SkillCategory;
  requiredHoursPerYear: number;
  description: string;
}

export const SKILL_CATEGORIES: Record<SkillCategory, SkillCategoryConfig> = {
  [SkillCategory.PAPER_CUTTING]: {
    name: '剪纸',
    code: SkillCategory.PAPER_CUTTING,
    requiredHoursPerYear: 120,
    description: '传统剪纸技艺',
  },
  [SkillCategory.POTTERY]: {
    name: '陶艺',
    code: SkillCategory.POTTERY,
    requiredHoursPerYear: 180,
    description: '传统陶瓷制作技艺',
  },
  [SkillCategory.Quyi]: {
    name: '曲艺',
    code: SkillCategory.Quyi,
    requiredHoursPerYear: 150,
    description: '传统曲艺表演技艺',
  },
};

export const getSkillCategoryLabel = (category: SkillCategory): string => {
  return SKILL_CATEGORIES[category]?.name || category;
};

export const getRequiredHours = (category: SkillCategory): number => {
  return SKILL_CATEGORIES[category]?.requiredHoursPerYear || 0;
};

export const BUSINESS_RULES = {
  MIN_SESSION_MINUTES: 30,
  MAX_SESSION_MINUTES: 240,
  MAX_DAILY_MINUTES: 360,
} as const;
