import type { RequestHandler } from 'express';
import * as campaigns from '../services/campaign.service';
import { allCampaignsSchema, listCampaignsSchema } from '../validators/campaign.validator';

type ById = RequestHandler<{ id: string }>;

export const postCampaign: RequestHandler = async (req, res) => {
  res.status(201).json({ data: await campaigns.createCampaign(req.body, req.user!) });
};

export const getCampaign: ById = async (req, res) => {
  res.json({ data: await campaigns.getPublicCampaign(req.params.id) });
};

export const getCampaigns: RequestHandler = async (req, res) => {
  res.json(await campaigns.searchCampaigns(listCampaignsSchema.parse(req.query)));
};

export const getTopCampaigns: RequestHandler = async (_req, res) => {
  res.json({ data: await campaigns.listTopCampaigns() });
};

export const getAllCampaigns: RequestHandler = async (req, res) => {
  res.json({ data: await campaigns.listAllCampaigns(allCampaignsSchema.parse(req.query)) });
};

export const getMyCampaigns: RequestHandler = async (req, res) => {
  res.json({ data: await campaigns.listCreatorCampaigns(req.user!.user_email) });
};

export const patchCampaign: ById = async (req, res) => {
  res.json({ data: await campaigns.updateCampaign(req.params.id, req.body, req.user!) });
};

export const patchCampaignStatus: ById = async (req, res) => {
  res.json({ data: await campaigns.changeCampaignStatus(req.params.id, req.body.status) });
};

export const removeCampaign: ById = async (req, res) => {
  await campaigns.deleteCampaign(req.params.id, req.user!);
  res.json({ data: { _id: req.params.id } });
};
