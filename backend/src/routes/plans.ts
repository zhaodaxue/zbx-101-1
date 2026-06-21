import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { authenticate, requireRole, AuthPayload } from '../utils/auth';
import { Role, SkillCategory, PlanStatus } from '@prisma/client';
import { validateYear } from '../utils/validation';
import { checkArchiveStatus, checkYearIsArchived } from '../middleware/archiveCheck';

const router = Router();

const createPlanSchema = z.object({
  apprenticeName: z.string().min(1, '徒弟姓名不能为空'),
  skillCategory: z.nativeEnum(SkillCategory),
  plannedHours: z.number().min(1, '计划学时必须大于0'),
  year: z.number().int(),
});

const reviewPlanSchema = z.object({
  status: z.enum([PlanStatus.APPROVED, PlanStatus.REJECTED]),
  reviewComment: z.string().optional(),
});

router.get('/', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user as AuthPayload;
    const { status, year } = req.query;

    const where: any = {};

    if (user.role === Role.INHERITOR) {
      where.inheritorId = user.userId;
    } else if (user.role === Role.APPRENTICE) {
      where.apprenticeName = user.name;
    }

    if (status && typeof status === 'string') {
      where.status = status as PlanStatus;
    }

    if (year && typeof year === 'string' && !isNaN(Number(year))) {
      where.year = Number(year);
    }

    const plans = await prisma.apprenticeshipPlan.findMany({
      where,
      include: {
        inheritor: { select: { id: true, name: true } },
        reviewer: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(plans);
  } catch (error) {
    console.error('获取带徒计划失败:', error);
    res.status(500).json({ error: '获取带徒计划失败' });
  }
});

router.get('/:id', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const user = (req as any).user as AuthPayload;

    const plan = await prisma.apprenticeshipPlan.findUnique({
      where: { id: Number(id) },
      include: {
        inheritor: { select: { id: true, name: true, username: true } },
        reviewer: { select: { id: true, name: true } },
      },
    });

    if (!plan) {
      res.status(404).json({ error: '带徒计划不存在' });
      return;
    }

    if (user.role === Role.INHERITOR && plan.inheritorId !== user.userId) {
      res.status(403).json({ error: '无权查看他人的带徒计划' });
      return;
    }

    res.json(plan);
  } catch (error) {
    console.error('获取带徒计划详情失败:', error);
    res.status(500).json({ error: '获取带徒计划详情失败' });
  }
});

router.post(
  '/',
  authenticate,
  requireRole(Role.INHERITOR),
  checkArchiveStatus,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = (req as any).user as AuthPayload;
      const { apprenticeName, skillCategory, plannedHours, year } = createPlanSchema.parse(req.body);

      const yearValidation = validateYear(year);
      if (!yearValidation.valid) {
        res.status(400).json({ error: yearValidation.message });
        return;
      }

      const isArchived = await checkYearIsArchived(year);
      if (isArchived) {
        res.status(403).json({ error: `${year} 年度已归档，无法创建计划` });
        return;
      }

      const inheritor = await prisma.user.findUnique({
        where: { id: user.userId },
      });

      if (inheritor?.skillCategory && inheritor.skillCategory !== skillCategory) {
        res.status(400).json({ error: '技艺门类必须与传承人所属门类一致' });
        return;
      }

      const existingPlan = await prisma.apprenticeshipPlan.findFirst({
        where: {
          inheritorId: user.userId,
          apprenticeName,
          year,
        },
      });

      if (existingPlan) {
        res.status(400).json({ error: '该徒弟本年度已有带徒计划' });
        return;
      }

      const plan = await prisma.apprenticeshipPlan.create({
        data: {
          inheritorId: user.userId,
          apprenticeName,
          skillCategory,
          plannedHours,
          year,
          status: PlanStatus.PENDING,
        },
        include: {
          inheritor: { select: { id: true, name: true } },
        },
      });

      res.status(201).json(plan);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0]?.message || '参数校验失败' });
        return;
      }
      console.error('创建带徒计划失败:', error);
      res.status(500).json({ error: '创建带徒计划失败' });
    }
  }
);

router.put(
  '/:id',
  authenticate,
  requireRole(Role.INHERITOR),
  checkArchiveStatus,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const user = (req as any).user as AuthPayload;
      const { apprenticeName, skillCategory, plannedHours, year } = createPlanSchema.partial().parse(req.body);

      const plan = await prisma.apprenticeshipPlan.findUnique({
        where: { id: Number(id) },
      });

      if (!plan) {
        res.status(404).json({ error: '带徒计划不存在' });
        return;
      }

      if (plan.inheritorId !== user.userId) {
        res.status(403).json({ error: '无权修改他人的带徒计划' });
        return;
      }

      if (plan.status !== PlanStatus.PENDING) {
        res.status(400).json({ error: '只能修改待审核状态的计划' });
        return;
      }

      const planYear = year || plan.year;
      const isArchived = await checkYearIsArchived(planYear);
      if (isArchived) {
        res.status(403).json({ error: `${planYear} 年度已归档，无法修改计划` });
        return;
      }

      const updatedPlan = await prisma.apprenticeshipPlan.update({
        where: { id: Number(id) },
        data: {
          ...(apprenticeName && { apprenticeName }),
          ...(skillCategory && { skillCategory }),
          ...(plannedHours && { plannedHours }),
          ...(year && { year }),
        },
        include: {
          inheritor: { select: { id: true, name: true } },
        },
      });

      res.json(updatedPlan);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0]?.message || '参数校验失败' });
        return;
      }
      console.error('更新带徒计划失败:', error);
      res.status(500).json({ error: '更新带徒计划失败' });
    }
  }
);

router.post(
  '/:id/review',
  authenticate,
  requireRole(Role.LIBRARIAN),
  checkArchiveStatus,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const user = (req as any).user as AuthPayload;
      const { status, reviewComment } = reviewPlanSchema.parse(req.body);

      const plan = await prisma.apprenticeshipPlan.findUnique({
        where: { id: Number(id) },
      });

      if (!plan) {
        res.status(404).json({ error: '带徒计划不存在' });
        return;
 }

      if (plan.status !== PlanStatus.PENDING) {
        res.status(400).json({ error: '该计划已审核，无法重复审核' });
        return;
      }

      const isArchived = await checkYearIsArchived(plan.year);
      if (isArchived) {
        res.status(403).json({ error: `${plan.year} 年度已归档，无法审核` });
        return;
      }

      const result = await prisma.$transaction(async (tx) => {
        const updatedPlan = await tx.apprenticeshipPlan.update({
          where: { id: Number(id) },
          data: {
            status,
            reviewComment,
            reviewedBy: user.userId,
            reviewedAt: new Date(),
          },
          include: {
            inheritor: { select: { id: true, name: true } },
            reviewer: { select: { id: true, name: true } },
          },
        });

        if (status === PlanStatus.APPROVED) {
          const existingApprenticeship = await tx.apprenticeship.findUnique({
            where: { planId: Number(id) },
          });

          if (!existingApprenticeship) {
            await tx.apprenticeship.create({
              data: {
                planId: Number(id),
                inheritorId: plan.inheritorId,
                apprenticeName: plan.apprenticeName,
                skillCategory: plan.skillCategory,
                plannedHours: plan.plannedHours,
                year: plan.year,
              },
            });
          }
        }

        return updatedPlan;
      });

      res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0]?.message || '参数校验失败' });
        return;
      }
      console.error('审核带徒计划失败:', error);
      res.status(500).json({ error: '审核带徒计划失败' });
    }
  }
);

export const plansRouter = router;
