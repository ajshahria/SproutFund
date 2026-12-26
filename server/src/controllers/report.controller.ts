import type { RequestHandler } from 'express';
import * as reports from '../services/report.service';

export const postReport: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await reports.createReport(req.body, req.user!) });
};

export const getReports: RequestHandler = async (_req, res) => {
  res.json({ data: await reports.listReports() });
};

export const patchReport: RequestHandler<{ id: string }> = async (req, res) => {
  res.json({ data: await reports.closeReport(req.params.id, req.body.status) });
};
