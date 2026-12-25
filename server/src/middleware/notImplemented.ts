import type { RequestHandler } from 'express';
import { AppError } from '../utils/AppError';

export const notImplemented: RequestHandler = () => {
  throw new AppError(501, 'Not implemented yet', 'NOT_IMPLEMENTED');
};
