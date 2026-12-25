import type { RequestHandler } from 'express';
import { notImplemented } from './notImplemented';

// Placeholder until T03. It blocks every request, so no private route can open without real auth.
export const verifyToken: RequestHandler = notImplemented;
