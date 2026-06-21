import { Router, Request, Response } from 'express';
import { SKILL_CATEGORIES, BUSINESS_RULES } from '../config/skillCategories';
import { Role, SkillCategory } from '@prisma/client';

const router = Router();

router.get('/skill-categories', (_req: Request, res: Response): void => {
  const categories = Object.values(SKILL_CATEGORIES).map((cat) => ({
    code: cat.code,
    name: cat.name,
    requiredHoursPerYear: cat.requiredHoursPerYear,
    description: cat.description,
  }));
  res.json(categories);
});

router.get('/business-rules', (_req: Request, res: Response): void => {
  res.json({
    minSessionMinutes: BUSINESS_RULES.MIN_SESSION_MINUTES,
    maxSessionMinutes: BUSINESS_RULES.MAX_SESSION_MINUTES,
    maxDailyMinutes: BUSINESS_RULES.MAX_DAILY_MINUTES,
  });
});

router.get('/roles', (_req: Request, res: Response): void => {
  res.json([
    { code: Role.INHERITOR, name: '传承人' },
    { code: Role.APPRENTICE, name: '徒弟' },
    { code: Role.LIBRARIAN, name: '馆员' },
  ]);
});

router.get('/skill-category-enum', (_req: Request, res: Response): void => {
  res.json(SkillCategory);
});

export const configRouter = router;
