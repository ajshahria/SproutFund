import mongoose, { type ClientSession } from 'mongoose';
import { Campaign } from '../models/Campaign';
import { Contribution } from '../models/Contribution';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import type {
  AllCampaignsQuery,
  CreateCampaignInput,
  ListCampaignsQuery,
  NewCampaignStatus,
  UpdateCampaignInput,
} from '../validators/campaign.validator';
import { escapeHtml, sendEmail } from './email.service';
import { notify } from './notification.service';

interface Actor {
  user_email: string;
  display_name: string;
  role: 'supporter' | 'creator' | 'admin';
  status: 'active' | 'suspended';
}

const notFound = () => new AppError(404, 'Campaign not found', 'NOT_FOUND');
const notOwner = () => new AppError(403, 'This campaign belongs to someone else', 'FORBIDDEN');

export async function createCampaign(input: CreateCampaignInput, creator: Actor) {
  const { request_id } = input;
  return mongoose.connection.transaction(async (session) => {
    // Writing to the creator makes a removal or role change at the same moment conflict and retry.
    // With a plain read, the campaign could be left without a creator to review its contributions.
    const owner = await User.findOneAndUpdate(
      { user_email: creator.user_email, role: 'creator' },
      { $set: { updatedAt: new Date() } },
      { returnDocument: 'after', session },
    );
    if (!owner) throw new AppError(403, 'You do not have permission to do this', 'FORBIDDEN');
    if (owner.status === 'suspended') {
      throw new AppError(403, 'Your account is suspended, so you cannot add campaigns', 'ACCOUNT_SUSPENDED');
    }

    // The write above makes repeats wait for each other, so the first one is already saved here
    const repeat = request_id && (await Campaign.findOne({ creator_email: owner.user_email, request_id }).session(session));
    if (repeat) return repeat;

    const [campaign] = await Campaign.create(
      [{ ...input, creator_name: owner.display_name, creator_email: owner.user_email }],
      { session },
    );
    return campaign;
  });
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
    { $unset: ['withdrawn_credits', 'request_id'] },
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
  if (creator.status === 'suspended') {
    throw new AppError(403, 'Your account is suspended, so you cannot edit campaigns', 'ACCOUNT_SUSPENDED');
  }
  const campaign = await Campaign.findOneAndUpdate(
    { _id: id, creator_email: creator.user_email, status: { $ne: 'suspended' } },
    input,
    { returnDocument: 'after' },
  );
  if (campaign) return campaign;

  const current = await Campaign.findById(id);
  if (!current) throw notFound();
  if (current.creator_email !== creator.user_email) throw notOwner();
  throw new AppError(409, 'This campaign is suspended, so you cannot edit it', 'CAMPAIGN_SUSPENDED');
}

/** Tells the creator inside the app. Call emailCreator with the same text after the transaction. */
const notifyCreator = (creatorEmail: string, message: string, session: ClientSession) =>
  notify({ message, toEmail: creatorEmail, actionRoute: '/dashboard/my-campaigns' }, session);

const emailCreator = (creatorEmail: string, subject: string, message: string) =>
  sendEmail({ to: creatorEmail, subject, html: `<p>${escapeHtml(message)}</p>` });

// New status -> the statuses it can follow
const ALLOWED_FROM: Record<NewCampaignStatus, ('pending' | 'approved' | 'suspended')[]> = {
  approved: ['pending', 'suspended'],
  rejected: ['pending'],
  suspended: ['approved'],
};

export async function changeCampaignStatus(id: string, status: NewCampaignStatus) {
  const { campaign, message } = await mongoose.connection.transaction(async (session) => {
    const campaign = await Campaign.findOneAndUpdate(
      { _id: id, status: { $in: ALLOWED_FROM[status] } },
      { status },
      { returnDocument: 'after', session },
    );
    if (!campaign) {
      const current = await Campaign.findById(id).session(session);
      if (!current) throw notFound();
      throw new AppError(409, `A campaign that is ${current.status} cannot be ${status}`, 'INVALID_STATUS_CHANGE');
    }
    const message = `Your campaign "${campaign.campaign_title}" was ${status}.`;
    await notifyCreator(campaign.creator_email, message, session);
    return { campaign, message };
  });
  await emailCreator(campaign.creator_email, `Campaign ${status}`, message);
  return campaign;
}

/**
 * Records which campaigns the creator's payouts came from, oldest campaign first.
 * Call it after a payout, so a later deletion only takes back credits that were not paid out.
 */
export async function assignPayouts(creator_email: string, session: ClientSession) {
  const creator = await User.findOne({ user_email: creator_email }).session(session);
  if (!creator) return;
  const campaigns = await Campaign.find({ creator_email })
    .select('+withdrawn_credits')
    .sort({ createdAt: 1, _id: 1 })
    .session(session);

  // Whatever the campaigns raised that the creator no longer holds was paid out
  const unpaid = campaigns.reduce((total, c) => total + c.amount_raised - c.withdrawn_credits, 0);
  let unassigned = unpaid - creator.raised_credits;
  for (const campaign of campaigns) {
    const credits = Math.min(unassigned, campaign.amount_raised - campaign.withdrawn_credits);
    if (credits <= 0) continue;
    await Campaign.updateOne({ _id: campaign._id }, { $inc: { withdrawn_credits: credits } }, { session });
    unassigned -= credits;
  }
}

type DeleteActor = Pick<Actor, 'role' | 'user_email'>;

/**
 * Deletes a campaign and refunds its approved and pending contributions.
 * Use it to join a larger transaction; otherwise use deleteCampaign.
 */
export async function deleteCampaignInSession(id: string, actor: DeleteActor, session: ClientSession) {
  const campaign = await Campaign.findById(id).session(session);
  if (!campaign) throw notFound();
  const isAdmin = actor.role === 'admin';
  if (!isAdmin && campaign.creator_email !== actor.user_email) throw notOwner();

  const refundable = { campaign_id: campaign._id, status: { $in: ['approved' as const, 'pending' as const] } };
  const contributions = await Contribution.find(refundable).session(session);

  let approvedTotal = 0;
  const refunds = new Map<string, number>();
  for (const { supporter_email, contribution_amount, status } of contributions) {
    refunds.set(supporter_email, (refunds.get(supporter_email) ?? 0) + contribution_amount);
    if (status === 'approved') approvedTotal += contribution_amount;
  }

  if (isAdmin) {
    // The platform covers what this campaign already paid out, so credits from other campaigns stay
    await assignPayouts(campaign.creator_email, session); // payouts made before they were recorded
    const { withdrawn_credits } = await Campaign.findById(id).select('+withdrawn_credits').session(session).orFail();
    const unpaid = approvedTotal - withdrawn_credits;
    await User.updateOne(
      { user_email: campaign.creator_email },
      [{ $set: { raised_credits: { $max: ['$reserved_credits', { $subtract: ['$raised_credits', unpaid] }] } } }],
      { session, updatePipeline: true },
    );
  } else {
    const { matchedCount } = await User.updateOne(
      {
        user_email: campaign.creator_email,
        $expr: { $gte: [{ $subtract: ['$raised_credits', '$reserved_credits'] }, approvedTotal] },
      },
      { $inc: { raised_credits: -approvedTotal } },
      { session },
    );
    if (matchedCount === 0) {
      throw new AppError(
        409,
        'You cannot delete this campaign because its credits were already withdrawn or requested',
        'CREDITS_WITHDRAWN',
      );
    }
  }

  for (const [user_email, credits] of refunds) {
    await User.updateOne({ user_email }, { $inc: { credits } }, { session });
  }
  await Contribution.updateMany(refundable, { status: 'refunded' }, { session });
  await Campaign.deleteOne({ _id: campaign._id }, { session });
  // An owner refunds paid-out credits from their other campaigns, so the payout now belongs to those
  if (!isAdmin) await assignPayouts(campaign.creator_email, session);
  return campaign;
}

export async function deleteCampaign(id: string, actor: DeleteActor) {
  const byAdmin = actor.role === 'admin';
  const { campaign, message } = await mongoose.connection.transaction(async (session) => {
    const campaign = await deleteCampaignInSession(id, actor, session);
    const message = `Your campaign "${campaign.campaign_title}" was deleted by an admin. Its supporters were refunded.`;
    if (byAdmin) await notifyCreator(campaign.creator_email, message, session);
    return { campaign, message };
  });
  if (byAdmin) await emailCreator(campaign.creator_email, 'Campaign deleted', message);
}
