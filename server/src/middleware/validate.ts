import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';

/** Checks the request body and replaces it with the parsed result. */
export const validate =
  (schema: ZodType): RequestHandler =>
  (req, _res, next) => {
    req.body = schema.parse(req.body);
    next();
  };
