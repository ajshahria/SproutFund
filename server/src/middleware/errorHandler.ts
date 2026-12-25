import type { ErrorRequestHandler } from 'express';
import { Error as MongooseError } from 'mongoose';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    res.status(err.status).json({ message: err.message, code: err.code });
  } else if (err instanceof ZodError) {
    const message = err.issues
      .map((issue) => (issue.path.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message))
      .join('; ');
    res.status(400).json({ message, code: 'VALIDATION_ERROR' });
  } else if (err instanceof MongooseError.CastError) {
    res.status(400).json({ message: `Invalid ${err.path}`, code: 'BAD_REQUEST' });
  } else if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    // Raised by express.json()
    res.status(400).json({ message: 'Invalid request body', code: 'BAD_REQUEST' });
  } else {
    console.error(err);
    res.status(500).json({ message: 'Something went wrong', code: 'INTERNAL_ERROR' });
  }
};
