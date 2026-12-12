import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { ZodError } from 'zod';
import { HttpError } from './lib/http';
import { authLimiter, globalLimiter } from './lib/limiters';
import authRoutes from './routes/auth';
import surveyRoutes from './routes/surveys';
import walletRoutes from './routes/wallet';
import adminRoutes from './routes/admin';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  throw new Error('Set JWT_SECRET (16+ characters) in server/.env');
}

const app = express();
app.set('trust proxy', 1); // correct client IPs for rate limiting behind a proxy
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));
app.use('/api', globalLimiter);

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/surveys', surveyRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/admin', adminRoutes);

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) return res.status(400).json({ error: err.issues[0]?.message ?? 'Invalid input', issues: err.issues });
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side' });
});

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => console.log(`Maoni Pay API on http://localhost:${port}`));
