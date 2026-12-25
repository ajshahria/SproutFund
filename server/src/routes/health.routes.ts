import { Router } from 'express';
import mongoose from 'mongoose';
import { connectDb } from '../config/db';
import { AppError } from '../utils/AppError';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    await connectDb();
    await mongoose.connection.db!.admin().ping();
  } catch (err) {
    console.error('Database check failed:', err instanceof Error ? err.message : err);
    throw new AppError(503, 'Database is not reachable', 'DATABASE_UNAVAILABLE');
  }
  res.json({ data: { status: 'ok', database: 'connected' } });
});

export default router;
