import type { RequestHandler } from 'express';
import { createSession } from '../services/auth.service';

export const postSession: RequestHandler = async (req, res) => {
  res.json({ data: await createSession(req.body) });
};
