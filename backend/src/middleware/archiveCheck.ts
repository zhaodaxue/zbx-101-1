import { Request, Response, NextFunction } from 'express';
import { prisma } from '../db';
import { ArchiveStatus } from '@prisma/client';

export const checkArchiveStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const year = extractYearFromRequest(req);

    if (year !== null) {
      const archive = await prisma.yearlyArchive.findUnique({
        where: { year },
      });

      if (archive && archive.status === ArchiveStatus.ARCHIVED) {
        res.status(403).json({
          error: `${year} 年度已归档，所有数据为只读状态`,
          code: 'ARCHIVED_READ_ONLY',
        });
        return;
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};

const extractYearFromRequest = (req: Request): number | null => {
  const body = req.body as any;
  const params = req.params as any;
  const query = req.query as any;

  if (body.year && typeof body.year === 'number') return body.year;
  if (params.year && !isNaN(Number(params.year))) return Number(params.year);
  if (query.year && typeof query.year === 'string' && !isNaN(Number(query.year))) {
    return Number(query.year);
  }
  if (body.date) {
    const date = new Date(body.date);
    if (!isNaN(date.getTime())) return date.getFullYear();
  }
  if (params.planId || body.planId || params.apprenticeshipId || body.apprenticeshipId) {
    return null;
  }

  return null;
};

export const checkYearIsArchived = async (year: number): Promise<boolean> => {
  const archive = await prisma.yearlyArchive.findUnique({
    where: { year },
  });
  return archive?.status === ArchiveStatus.ARCHIVED;
};
