import type { RequestHandler } from 'express';
import * as withdrawals from '../services/withdrawal.service';
import { myWithdrawalsSchema } from '../validators/withdrawal.validator';

export const postWithdrawal: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await withdrawals.requestWithdrawal(req.body, req.user!) });
};

export const getMyWithdrawals: RequestHandler = async (req, res) => {
  const query = myWithdrawalsSchema.parse(req.query);
  res.json({ data: await withdrawals.listCreatorWithdrawals(req.user!.user_email, query) });
};

export const getPendingWithdrawals: RequestHandler = async (_req, res) => {
  res.json({ data: await withdrawals.listPendingWithdrawals() });
};

export const patchWithdrawalApprove: RequestHandler<{ id: string }> = async (req, res) => {
  res.json({ data: await withdrawals.approveWithdrawal(req.params.id) });
};
