import type { RequestHandler } from 'express';
import * as campaigns from '../services/campaign.service';

type ById = RequestHandler<{ id: string }>;

export const postCampaign: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await campaigns.createCampaign(req.body, req.user!) });
};

export const getCampaign: ById = async (req, res) => {
  res.json({ data: await campaigns.getPublicCampaign(req.params.id) });
};

export const getMyCampaigns: RequestHandler = async (req, res) => {
  res.json({ data: await campaigns.listCreatorCampaigns(req.user!.user_email) });
};

export const patchCampaign: ById = async (req, res) => {
  res.json({ data: await campaigns.updateCampaign(req.params.id, req.body, req.user!) });
};
