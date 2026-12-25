import type { RequestHandler } from 'express';
import { notImplemented } from './notImplemented';

export type Role = 'supporter' | 'creator' | 'admin';

// Placeholder until T03. It blocks every request, like verifyToken.
export const requireRole = (..._roles: Role[]): RequestHandler => notImplemented;
