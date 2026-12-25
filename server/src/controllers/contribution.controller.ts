import type { RequestHandler } from 'express';
import * as contributions from '../services/contribution.service';
import { myContributionsSchema } from '../validators/contribution.validator';

export const postContribution: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await contributions.createContribution(req.body, req.user!) });
};

export const getMyContributions: RequestHandler = async (req, res) => {
  const query = myContributionsSchema.parse(req.query);
  res.json(await contributions.listSupporterContributions(req.user!.user_email, query));
};

export const getContributionsToReview: RequestHandler = async (req, res) => {
  res.json({ data: await contributions.listContributionsToReview(req.user!.user_email) });
};
