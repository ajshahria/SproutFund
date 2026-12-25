import type { RequestHandler } from 'express';
import { AppError } from '../utils/AppError';

export type Role = 'supporter' | 'creator' | 'admin';

/** Use after verifyToken. */
export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, 'You do not have permission to do this', 'FORBIDDEN');
    }
    next();
  };
