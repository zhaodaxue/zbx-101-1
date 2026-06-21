import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { authenticate, requireRole, AuthPayload } from '../utils/auth';
import { Role, ArchiveStatus, PlanStatus } from '@prisma/client';
import { getRequiredHours } from '../config/skillCategories';
import { checkYearIsArchived } from '../middleware/archiveCheck';

const router = Router();

const archiveYearSchema = z.object({
  year: z.number().int().min(2020),
});

router.get('/', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const archives = await prisma.yearlyArchive.findMany({
      include: {
        archivist: { select: { id: true, name: true } },
        _count: {
          select: { reviews: true },
        },
      },
      orderBy: { year: 'desc' },
    });

    const result = await Promise.all(
      archives.map(async (archive) => {
        const qualifiedCount = await prisma.yearlyReview.count({
          where: { archiveId: archive.id, isQualified: true },
        });
        return {
          ...archive,
          qualifiedCount,
        };
      })
    );

    res.json(result);
  } catch (error) {
    console.error('获取归档列表失败:', error);
    res.status(500).json({ error: '获取归档列表失败' });
  }
});

router.get('/:year', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { year } = req.params;
    const yearNum = Number(year);

    const archive = await prisma.yearlyArchive.findUnique({
      where: { year: yearNum },
      include: {
        archivist: { select: { id: true, name: true } },
        reviews: {
          include: {
            reviewer: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!archive) {
      res.status(404).json({ error: '该年度归档不存在' });
      return;
    }

    res.json(archive);
  } catch (error) {
    console.error('获取归档详情失败:', error);
    res.status(500).json({ error: '获取归档详情失败' });
  }
});

router.post(
  '/generate',
  authenticate,
  requireRole(Role.LIBRARIAN),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = (req as any).user as AuthPayload;
      const { year } = archiveYearSchema.parse(req.body);

      const existingArchive = await prisma.yearlyArchive.findUnique({
        where: { year },
      });

      if (existingArchive && existingArchive.status === ArchiveStatus.ARCHIVED) {
        res.status(400).json({ error: `${year} 年度已归档，无法重新生成` });
        return;
      }

      const apprenticeships = await prisma.apprenticeship.findMany({
        where: { year },
        include: {
          inheritor: { select: { name: true } },
          plan: { select: { status: true } },
          trainingRecords: {
            where: { status: 'VERIFIED' },
            select: { durationMinutes: true },
          },
        },
      });

      const reviews = await prisma.$transaction(async (tx) => {
        const archive = await tx.yearlyArchive.upsert({
          where: { year },
          create: {
            year,
            status: ArchiveStatus.OPEN,
          },
          update: {},
        });

        await tx.yearlyReview.deleteMany({
          where: { archiveId: archive.id },
        });

        const reviewData = apprenticeships.map((apprenticeship) => {
          const actualMinutes = apprenticeship.trainingRecords.reduce(
            (sum, r) => sum + r.durationMinutes,
            0
          );
          const actualHours = Math.round(actualMinutes / 60);
          const requiredHours = getRequiredHours(apprenticeship.skillCategory);
          const isQualified =
            apprenticeship.plan?.status === PlanStatus.APPROVED && actualHours >= requiredHours;

          return {
            year,
            archiveId: archive.id,
            apprenticeshipId: apprenticeship.id,
            planId: apprenticeship.planId,
            inheritorName: apprenticeship.inheritor.name,
            apprenticeName: apprenticeship.apprenticeName,
            skillCategory: apprenticeship.skillCategory,
            plannedHours: apprenticeship.plannedHours,
            actualHours,
            requiredHours,
            isQualified,
          };
        });

        const createdReviews = await Promise.all(
          reviewData.map((data) =>
            tx.yearlyReview.create({
              data,
              include: {
                reviewer: { select: { id: true, name: true } },
              },
            })
          )
        );

        return createdReviews;
      });

      res.json({
        message: `已生成 ${year} 年度审核汇总，共 ${reviews.length} 条记录`,
        reviews,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0]?.message || '参数校验失败' });
        return;
      }
      console.error('生成年度审核汇总失败:', error);
      res.status(500).json({ error: '生成年度审核汇总失败' });
    }
  }
);

router.post(
  '/archive',
  authenticate,
  requireRole(Role.LIBRARIAN),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = (req as any).user as AuthPayload;
      const { year } = archiveYearSchema.parse(req.body);

      const existingArchive = await prisma.yearlyArchive.findUnique({
        where: { year },
        include: { reviews: true },
      });

      if (!existingArchive) {
        res.status(400).json({ error: `${year} 年度尚未生成审核汇总，请先生成` });
        return;
      }

      if (existingArchive.status === ArchiveStatus.ARCHIVED) {
        res.status(400).json({ error: `${year} 年度已归档，无法重复归档` });
        return;
      }

      if (existingArchive.reviews.length === 0) {
        res.status(400).json({ error: `${year} 年度审核汇总为空，请先生成` });
        return;
      }

      const result = await prisma.$transaction(async (tx) => {
        const archive = await tx.yearlyArchive.update({
          where: { year },
          data: {
            status: ArchiveStatus.ARCHIVED,
            archivedBy: user.userId,
            archivedAt: new Date(),
          },
          include: {
            archivist: { select: { id: true, name: true } },
          },
        });

        await tx.apprenticeship.updateMany({
          where: { year },
          data: { status: ArchiveStatus.ARCHIVED },
        });

        await tx.yearlyReview.updateMany({
          where: { archiveId: archive.id },
          data: {
            reviewedBy: user.userId,
            reviewedAt: new Date(),
          },
        });

        return archive;
      });

      res.json({
        message: `${year} 年度归档完成，全站该年度数据已设为只读`,
        archive: result,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0]?.message || '参数校验失败' });
        return;
      }
      console.error('年度归档失败:', error);
      res.status(500).json({ error: '年度归档失败' });
    }
  }
);

router.get('/status/:year', async (req: Request, res: Response): Promise<void> => {
  try {
    const { year } = req.params;
    const yearNum = Number(year);

    const isArchived = await checkYearIsArchived(yearNum);

    res.json({
      year: yearNum,
      isArchived,
    });
  } catch (error) {
    console.error('获取归档状态失败:', error);
    res.status(500).json({ error: '获取归档状态失败' });
  }
});

export const archiveRouter = router;
