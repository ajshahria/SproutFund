import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { AppError } from './utils/AppError';

const app = express();

app.use(cors({ origin: env.CLIENT_URL }));
app.use(express.json());

app.use(() => {
  throw new AppError(404, 'Route not found', 'NOT_FOUND');
});
app.use(errorHandler);

export default app;
