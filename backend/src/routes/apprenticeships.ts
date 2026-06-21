import { Router, Request, Response } from 'express';
import { prisma } from '../db';
import { authenticate, requireRole, AuthPayload } from '../utils/auth';
import { Role, ArchiveStatus } from '@prisma/client';

const router = Router();

router.get('/', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user as AuthPayload;
    const { year, status } = req.query;

    const where: any = {};

    if (user.role === Role.INHERITOR) {
      where.inheritorId = user.userId;
    } else if (user.role === Role.APPRENTICE) {
      where.apprenticeName = user.name;
    }

    if (year && typeof year === 'string' && !isNaN(Number(year))) {
      where.year = Number(year);
    }

    if (status && typeof status === 'string') {
      where.status = status as ArchiveStatus;
    }

    const apprenticeships = await prisma.apprenticeship.findMany({
      where,
      include: {
        inheritor: { select: { id: true, name: true } },
        apprentice: { select: { id: true, name: true } },
        plan: { select: { id: true, status: true } },
        _count: {
          select: { trainingRecords: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const result = await Promise.all(
      apprenticeships.map(async (a) => {
        const totalMinutes = await prisma.trainingRecord.aggregate({
          where: { apprenticeshipId: a.id },
          _sum: { durationMinutes: true },
        });
        return {
          ...a,
          totalHours: Math.round((totalMinutes._sum.durationMinutes || 0) / 60),
          totalMinutes: totalMinutes._sum.durationMinutes || 0,
        };
      })
    );

    res.json(result);
  } catch (error) {
    console.error('获取师徒关系失败:', error);
    res.status(500).json({ error: '获取师徒关系失败' });
  }
});

router.get('/:id', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const user = (req as any).user as AuthPayload;

    const apprenticeship = await prisma.apprenticeship.findUnique({
      where: { id: Number(id) },
      include: {
        inheritor: { select: { id: true, name: true, username: true } },
        apprentice: { select: { id: true, name: true, username: true } },
        plan: true,
        trainingRecords: {
          include: {
            submitter: { select: { id: true, name: true } },
            verifier: { select: { id: true, name: true } },
          },
          orderBy: { date: 'desc' },
        },
      },
    });

    if (!apprenticeship) {
      res.status(404).json({ error: '师徒关系不存在' });
      return;
    }

    if (user.role === Role.INHERITOR && apprenticeship.inheritorId !== user.userId) {
      res.status(403).json({ error: '无权查看他人的师徒关系' });
      return;
    }

    if (user.role === Role.APPRENTICE && apprenticeship.apprenticeName !== user.name) {
      res.status(403).json({ error: '无权查看他人的师徒关系' });
      return;
    }

    const totalMinutes = apprenticeship.trainingRecords.reduce(
      (sum, r) => sum + r.durationMinutes,
      0
    );

    res.json({
      ...apprenticeship,
      totalHours: Math.round(totalMinutes / 60),
      totalMinutes,
    });
  } catch (error) {
    console.error('获取师徒关系详情失败:', error);
    res.status(500).json({ error: '获取师徒关系详情失败' });
  }
});

export const apprenticeshipsRouter = router;
