import { Campaign } from '../models/Campaign';
import { AppError } from '../utils/AppError';
import type {
  AllCampaignsQuery,
  CreateCampaignInput,
  ListCampaignsQuery,
  UpdateCampaignInput,
} from '../validators/campaign.validator';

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

// _id breaks ties, so a campaign never shows on two pages
const SORTS: Record<ListCampaignsQuery['sort'], Record<string, 1 | -1>> = {
  newest: { createdAt: -1, _id: -1 },
  ending_soon: { deadline: 1, _id: 1 },
  most_funded: { amount_raised: -1, _id: 1 },
  goal_low: { funding_goal: 1, _id: 1 },
  goal_high: { funding_goal: -1, _id: 1 },
};

/** Approved campaigns whose deadline has not passed. */
export async function searchCampaigns(query: ListCampaignsQuery) {
  const { search, category, minGoal, maxGoal, deadlineBefore, sort, page, limit } = query;

  const filters: Record<string, unknown>[] = [{ status: 'approved', deadline: { $gt: new Date() } }];
  if (category) filters.push({ category });
  if (minGoal !== undefined) filters.push({ funding_goal: { $gte: minGoal } });
  if (maxGoal !== undefined) filters.push({ funding_goal: { $lte: maxGoal } });
  if (deadlineBefore) filters.push({ deadline: { $lt: deadlineBefore } });
  if (search) {
    const pattern = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    filters.push({ $or: [{ campaign_title: pattern }, { campaign_story: pattern }, { creator_name: pattern }] });
  }

  const [result] = await Campaign.aggregate([
    { $match: { $and: filters } },
    { $sort: SORTS[sort] },
    { $facet: { items: [{ $skip: (page - 1) * limit }, { $limit: limit }], count: [{ $count: 'total' }] } },
  ]);
  const total: number = result.count[0]?.total ?? 0;
  return { data: result.items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export const listTopCampaigns = () =>
  Campaign.find({ status: 'approved' }).sort({ amount_raised: -1, _id: 1 }).limit(6);

export const listAllCampaigns = ({ status }: AllCampaignsQuery) =>
  Campaign.find(status ? { status } : {}).sort({ createdAt: -1 });

export const listCreatorCampaigns = (creatorEmail: string) =>
  Campaign.find({ creator_email: creatorEmail }).sort({ deadline: -1 });

export async function updateCampaign(id: string, input: UpdateCampaignInput, creator: Actor) {
  const campaign = await Campaign.findOneAndUpdate({ _id: id, creator_email: creator.user_email }, input, {
    returnDocument: 'after',
  });
  if (!campaign) throw (await Campaign.exists({ _id: id })) ? notOwner() : notFound();
  return campaign;
}
