import { rateLimit } from 'express-rate-limit';

/**
 * Limits how many changes one IP address can make in 15 minutes. Reads are not counted.
 * Counts are kept in memory, so on Vercel each running instance has its own.
 */
export const limitWrites = (limit: number) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.method === 'GET',
    message: { message: 'Too many requests. Please wait a few minutes and try again.', code: 'RATE_LIMITED' },
  });
