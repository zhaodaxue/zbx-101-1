import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { comparePassword, generateToken, AuthPayload, authenticate } from '../utils/auth';

const router = Router();

const loginSchema = z.object({
  username: z.string().min(1, '用户名不能为空'),
  password: z.string().min(1, '密码不能为空'),
});

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      res.status(401).json({ error: '用户名或密码错误' });
      return;
    }

    const passwordValid = await comparePassword(password, user.passwordHash);
    if (!passwordValid) {
      res.status(401).json({ error: '用户名或密码错误' });
      return;
    }

    const payload: AuthPayload = {
      userId: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
    };

    const token = generateToken(payload);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        skillCategory: user.skillCategory,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0]?.message || '参数校验失败' });
      return;
    }
    console.error('登录失败:', error);
    res.status(500).json({ error: '登录失败' });
  }
});

router.get('/me', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user as AuthPayload;
    const fullUser = await prisma.user.findUnique({
      where: { id: user.userId },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        skillCategory: true,
      },
    });
    if (!fullUser) {
      res.status(401).json({ error: '用户不存在' });
      return;
    }
    res.json(fullUser);
  } catch (error) {
    console.error('获取用户信息失败:', error);
    res.status(500).json({ error: '获取用户信息失败' });
  }
});

export const authRouter = router;
