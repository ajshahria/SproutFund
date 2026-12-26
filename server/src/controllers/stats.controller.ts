import type { RequestHandler } from 'express';
import * as stats from '../services/stats.service';

export const getPublicStats: RequestHandler = async (_req, res) => {
  res.json({ data: await stats.getPublicStats() });
};

export const getDashboardStats: RequestHandler = async (req, res) => {
  res.json({ data: await stats.getDashboardStats(req.user!) });
};
