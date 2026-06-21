import express, { Request, Response } from 'express';
import cors from 'cors';
import { connectDB } from './db';
import { authRouter } from './routes/auth';
import { plansRouter } from './routes/plans';
import { apprenticeshipsRouter } from './routes/apprenticeships';
import { trainingRouter } from './routes/training';
import { archiveRouter } from './routes/archive';
import { configRouter } from './routes/config';
import { authenticate } from './utils/auth';

const PORT = process.env.PORT || 3000;
const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/auth/me', authenticate, authRouter);
app.use('/api/plans', plansRouter);
app.use('/api/apprenticeships', apprenticeshipsRouter);
app.use('/api/training', trainingRouter);
app.use('/api/archive', archiveRouter);
app.use('/api/config', configRouter);

app.use((err: any, _req: Request, res: Response, _next: any) => {
  console.error('服务器错误:', err);
  res.status(500).json({ error: err.message || '服务器内部错误' });
});

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
    console.log(`📡 API 健康检查: http://localhost:${PORT}/api/health`);
  });
};

startServer().catch((err) => {
  console.error('启动服务器失败:', err);
  process.exit(1);
});
