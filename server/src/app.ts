import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { connectDb } from './config/db';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { limitWrites } from './middleware/rateLimit';
import authRoutes from './routes/auth.routes';
import campaignRoutes from './routes/campaigns.routes';
import contributionRoutes from './routes/contributions.routes';
import healthRoutes from './routes/health.routes';
import notificationRoutes from './routes/notifications.routes';
import paymentRoutes from './routes/payments.routes';
import reportRoutes from './routes/reports.routes';
import statsRoutes from './routes/stats.routes';
import userRoutes from './routes/users.routes';
import withdrawalRoutes from './routes/withdrawals.routes';
import { AppError } from './utils/AppError';

const app = express();

// Vercel's proxy passes on the visitor's address. Elsewhere that header could be faked.
if (process.env.VERCEL) app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL }));
app.use(express.json());

app.use('/api/v1/health', healthRoutes);

app.use('/api/v1/auth', limitWrites(30));
app.use('/api/v1/contributions', limitWrites(100));
app.use('/api/v1/payments', limitWrites(30));
app.use('/api/v1/reports', limitWrites(30));

// Every route below needs the database
app.use('/api/v1', async (_req, _res, next) => {
  await connectDb();
  next();
});
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/campaigns', campaignRoutes);
app.use('/api/v1/contributions', contributionRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/withdrawals', withdrawalRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/stats', statsRoutes);

app.use(() => {
  throw new AppError(404, 'Route not found', 'NOT_FOUND');
});
app.use(errorHandler);

export default app;
