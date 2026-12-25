import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import type { HydratedDocument, InferSchemaType } from 'mongoose';
import { env } from '../config/env';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';

declare global {
  namespace Express {
    interface Request {
      /** Set by verifyToken, so it is always there on private routes. */
      user?: HydratedDocument<InferSchemaType<typeof User.schema>>;
    }
  }
}

function readUserId(header = ''): string | undefined {
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return undefined;
  try {
    return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }).sub as string | undefined;
  } catch {
    return undefined;
  }
}

/** Loads the user on every request, so removed users and role changes apply at once. */
export const verifyToken: RequestHandler = async (req, _res, next) => {
  const userId = readUserId(req.headers.authorization);
  const user = userId ? await User.findById(userId) : null;
  if (!user) throw new AppError(401, 'Please log in to continue', 'UNAUTHORIZED');
  req.user = user;
  next();
};
