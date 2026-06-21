export enum Role {
  INHERITOR = 'INHERITOR',
  APPRENTICE = 'APPRENTICE',
  LIBRARIAN = 'LIBRARIAN',
}

export enum SkillCategory {
  PAPER_CUTTING = 'PAPER_CUTTING',
  POTTERY = 'POTTERY',
  Quyi = 'Quyi',
}

export enum PlanStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum RecordStatus {
  SUBMITTED = 'SUBMITTED',
  VERIFIED = 'VERIFIED',
}

export enum ArchiveStatus {
  OPEN = 'OPEN',
  ARCHIVED = 'ARCHIVED',
}

export interface User {
  id: number;
  username: string;
  name: string;
  role: Role;
  skillCategory?: SkillCategory;
}

export interface SkillCategoryConfig {
  code: SkillCategory;
  name: string;
  requiredHoursPerYear: number;
  description: string;
}

export interface BusinessRules {
  minSessionMinutes: number;
  maxSessionMinutes: number;
  maxDailyMinutes: number;
}

export interface ApprenticeshipPlan {
  id: number;
  inheritorId: number;
  apprenticeName: string;
  skillCategory: SkillCategory;
  plannedHours: number;
  status: PlanStatus;
  year: number;
  reviewComment?: string;
  reviewedBy?: number;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
  inheritor: { id: number; name: string };
  reviewer?: { id: number; name: string };
}

export interface Apprenticeship {
  id: number;
  planId: number;
  inheritorId: number;
  apprenticeId?: number;
  apprenticeName: string;
  skillCategory: SkillCategory;
  plannedHours: number;
  year: number;
  status: ArchiveStatus;
  createdAt: string;
  updatedAt: string;
  inheritor: { id: number; name: string };
  apprentice?: { id: number; name: string };
  plan: { id: number; status: PlanStatus };
  trainingRecords: TrainingRecord[];
  totalHours: number;
  totalMinutes: number;
  _count: { trainingRecords: number };
}

export interface TrainingRecord {
  id: number;
  apprenticeshipId: number;
  date: string;
  durationMinutes: number;
  witnessName: string;
  submittedBy: number;
  status: RecordStatus;
  verifiedBy?: number;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
  apprenticeship: {
    id: number;
    inheritor: { id: number; name: string };
  };
  submitter: { id: number; name: string; role: Role };
  verifier?: { id: number; name: string };
}

export interface YearlyArchive {
  id: number;
  year: number;
  status: ArchiveStatus;
  archivedBy?: number;
  archivedAt?: string;
  createdAt: string;
  updatedAt: string;
  archivist?: { id: number; name: string };
  reviews: YearlyReview[];
  _count: { reviews: number };
  qualifiedCount?: number;
}

export interface YearlyReview {
  id: number;
  year: number;
  archiveId: number;
  apprenticeshipId: number;
  planId: number;
  inheritorName: string;
  apprenticeName: string;
  skillCategory: SkillCategory;
  plannedHours: number;
  actualHours: number;
  requiredHours: number;
  isQualified: boolean;
  reviewedBy?: number;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
  reviewer?: { id: number; name: string };
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface CreatePlanRequest {
  apprenticeName: string;
  skillCategory: SkillCategory;
  plannedHours: number;
  year: number;
}

export interface ReviewPlanRequest {
  status: PlanStatus.APPROVED | PlanStatus.REJECTED;
  reviewComment?: string;
}

export interface CreateTrainingRecordRequest {
  apprenticeshipId: number;
  date: string;
  durationMinutes: number;
  witnessName: string;
}
