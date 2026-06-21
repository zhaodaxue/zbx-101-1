import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { authenticate, requireRole, AuthPayload } from '../utils/auth';
import { Role, RecordStatus } from '@prisma/client';
import {
  validateSessionDuration,
  validateDailyTotal,
  validateWitness,
} from '../utils/validation';
import { checkArchiveStatus, checkYearIsArchived } from '../middleware/archiveCheck';

const router = Router();

const createRecordSchema = z.object({
  apprenticeshipId: z.number().int(),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: '日期格式无效',
  }),
  durationMinutes: z.number().int(),
  witnessName: z.string().min(1, '见证人姓名不能为空'),
});

router.get('/', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user as AuthPayload;
    const { apprenticeshipId, year, month } = req.query;

    const where: any = {};

    if (apprenticeshipId && typeof apprenticeshipId === 'string' && !isNaN(Number(apprenticeshipId))) {
      where.apprenticeshipId = Number(apprenticeshipId);
    }

    if (year && typeof year === 'string' && !isNaN(Number(year))) {
      const yearNum = Number(year);
      where.date = {
        gte: new Date(`${yearNum}-01-01`),
        lt: new Date(`${yearNum + 1}-01-01`),
      };
    }

    if (month && typeof month === 'string' && !isNaN(Number(month)) && year) {
      const yearNum = Number(year);
      const monthNum = Number(month);
      where.date = {
        gte: new Date(yearNum, monthNum - 1, 1),
        lt: new Date(yearNum, monthNum, 1),
      };
    }

    if (user.role === Role.INHERITOR || user.role === Role.APPRENTICE) {
      const apprenticeships = await prisma.apprenticeship.findMany({
        where:
          user.role === Role.INHERITOR
            ? { inheritorId: user.userId }
            : { apprenticeName: user.name },
        select: { id: true },
      });
      const apprenticeshipIds = apprenticeships.map((a) => a.id);
      if (apprenticeshipIds.length > 0) {
        where.apprenticeshipId = { in: apprenticeshipIds };
      }
    }

    const records = await prisma.trainingRecord.findMany({
      where,
      include: {
        apprenticeship: {
          include: {
            inheritor: { select: { id: true, name: true } },
          },
        },
        submitter: { select: { id: true, name: true, role: true } },
        verifier: { select: { id: true, name: true } },
      },
      orderBy: { date: 'desc' },
    });

    res.json(records);
  } catch (error) {
    console.error('获取学时记录失败:', error);
    res.status(500).json({ error: '获取学时记录失败' });
  }
});

router.post(
  '/',
  authenticate,
  requireRole(Role.INHERITOR, Role.APPRENTICE),
  checkArchiveStatus,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const user = (req as any).user as AuthPayload;
      const { apprenticeshipId, date, durationMinutes, witnessName } = createRecordSchema.parse(req.body);

      const apprenticeship = await prisma.apprenticeship.findUnique({
        where: { id: apprenticeshipId },
        include: {
          inheritor: { select: { name: true } },
        },
      });

      if (!apprenticeship) {
        res.status(404).json({ error: '师徒关系不存在' });
        return;
      }

      const recordYear = new Date(date).getFullYear();
      const isArchived = await checkYearIsArchived(recordYear);
      if (isArchived) {
        res.status(403).json({ error: `${recordYear} 年度已归档，无法添加学时记录` });
        return;
      }

      if (apprenticeship.status === 'ARCHIVED') {
        res.status(403).json({ error: '该师徒关系已归档，无法添加学时记录' });
        return;
      }

      const isInvolved =
        (user.role === Role.INHERITOR && apprenticeship.inheritorId === user.userId) ||
        (user.role === Role.APPRENTICE && apprenticeship.apprenticeName === user.name);

      if (!isInvolved) {
        res.status(403).json({ error: '无权为该师徒关系添加学时记录' });
        return;
      }

      const durationValidation = validateSessionDuration(durationMinutes);
      if (!durationValidation.valid) {
        res.status(400).json({ error: durationValidation.message });
        return;
      }

      const witnessValidation = validateWitness(
        witnessName,
        apprenticeship.inheritor.name,
        apprenticeship.apprenticeName
      );
      if (!witnessValidation.valid) {
        res.status(400).json({ error: witnessValidation.message });
        return;
      }

      const recordDate = new Date(date);
      recordDate.setHours(0, 0, 0, 0);
      const nextDay = new Date(recordDate);
      nextDay.setDate(nextDay.getDate() + 1);

      const existingRecords = await prisma.trainingRecord.findMany({
        where: {
          apprenticeshipId,
          date: {
            gte: recordDate,
            lt: nextDay,
          },
        },
      });

      const existingDailyTotal = existingRecords.reduce((sum, r) => sum + r.durationMinutes, 0);
      const dailyValidation = validateDailyTotal(durationMinutes, existingDailyTotal);
      if (!dailyValidation.valid) {
        res.status(400).json({ error: dailyValidation.message });
        return;
      }

      const record = await prisma.trainingRecord.create({
        data: {
          apprenticeshipId,
          date: new Date(date),
          durationMinutes,
          witnessName,
          submittedBy: user.userId,
          status: RecordStatus.SUBMITTED,
        },
        include: {
          apprenticeship: {
            include: {
              inheritor: { select: { id: true, name: true } },
            },
          },
          submitter: { select: { id: true, name: true, role: true } },
        },
      });

      res.status(201).json(record);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: error.errors[0]?.message || '参数校验失败' });
        return;
      }
      console.error('创建学时记录失败:', error);
      res.status(500).json({ error: '创建学时记录失败' });
    }
  }
);

router.post(
  '/:id/verify',
  authenticate,
  requireRole(Role.LIBRARIAN),
  checkArchiveStatus,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const user = (req as any).user as AuthPayload;

      const record = await prisma.trainingRecord.findUnique({
        where: { id: Number(id) },
        include: {
          apprenticeship: { select: { year: true } },
        },
      });

      if (!record) {
        res.status(404).json({ error: '学时记录不存在' });
        return;
      }

      if (record.status === RecordStatus.VERIFIED) {
        res.status(400).json({ error: '该记录已核实，无法重复核实' });
        return;
      }

      const isArchived = await checkYearIsArchived(record.apprenticeship.year);
      if (isArchived) {
        res.status(403).json({ error: `${record.apprenticeship.year} 年度已归档，无法核实` });
        return;
      }

      const updatedRecord = await prisma.trainingRecord.update({
        where: { id: Number(id) },
        data: {
          status: RecordStatus.VERIFIED,
          verifiedBy: user.userId,
          verifiedAt: new Date(),
        },
        include: {
          apprenticeship: {
            include: {
              inheritor: { select: { id: true, name: true } },
            },
          },
          submitter: { select: { id: true, name: true, role: true } },
          verifier: { select: { id: true, name: true } },
        },
      });

      res.json(updatedRecord);
    } catch (error) {
      console.error('核实学时记录失败:', error);
      res.status(500).json({ error: '核实学时记录失败' });
    }
  }
);

export const trainingRouter = router;
