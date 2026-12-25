import { Campaign } from '../models/Campaign';
import { AppError } from '../utils/AppError';
import type { CreateCampaignInput, UpdateCampaignInput } from '../validators/campaign.validator';

interface Actor {
  user_email: string;
  display_name: string;
  role: 'supporter' | 'creator' | 'admin';
  status: 'active' | 'suspended';
}

const notFound = () => new AppError(404, 'Campaign not found', 'NOT_FOUND');
const notOwner = () => new AppError(403, 'This campaign belongs to someone else', 'FORBIDDEN');

export async function createCampaign(input: CreateCampaignInput, creator: Actor) {
  if (creator.status === 'suspended') {
    throw new AppError(403, 'Your account is suspended, so you cannot add campaigns', 'ACCOUNT_SUSPENDED');
  }
  return Campaign.create({ ...input, creator_name: creator.display_name, creator_email: creator.user_email });
}

/** The public view, so only approved campaigns. */
export async function getPublicCampaign(id: string) {
  const campaign = await Campaign.findOne({ _id: id, status: 'approved' });
  if (!campaign) throw notFound();
  return campaign;
}

export const listCreatorCampaigns = (creatorEmail: string) =>
  Campaign.find({ creator_email: creatorEmail }).sort({ deadline: -1 });

export async function updateCampaign(id: string, input: UpdateCampaignInput, creator: Actor) {
  const campaign = await Campaign.findOneAndUpdate({ _id: id, creator_email: creator.user_email }, input, {
    returnDocument: 'after',
  });
  if (!campaign) throw (await Campaign.exists({ _id: id })) ? notOwner() : notFound();
  return campaign;
}
