import mongoose from 'mongoose';
import { Campaign } from '../models/Campaign';
import { Contribution } from '../models/Contribution';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import type { CreateContributionInput, MyContributionsQuery } from '../validators/contribution.validator';
import { escapeHtml, sendEmail } from './email.service';
import { notify } from './notification.service';

interface Supporter {
  user_email: string;
  display_name: string;
}

export async function createContribution(input: CreateContributionInput, supporter: Supporter) {
  const { campaign_id, contribution_amount, request_id } = input;

  return mongoose.connection.transaction(async (session) => {
    // Writing to the supporter makes a suspension or role change at the same moment conflict and retry
    const account = await User.findOneAndUpdate(
      { user_email: supporter.user_email, role: 'supporter' },
      { $set: { updatedAt: new Date() } },
      { returnDocument: 'after', session },
    );
    if (!account) throw new AppError(403, 'You do not have permission to do this', 'FORBIDDEN');
    if (account.status === 'suspended') {
      throw new AppError(403, 'Your account is suspended, so you cannot contribute', 'ACCOUNT_SUSPENDED');
    }

    // The write above makes repeats wait for each other, so the first one is already saved here
    const repeat = request_id && (await Contribution.findOne({ supporter_email: supporter.user_email, request_id }).session(session));
    if (repeat) return repeat;

    // Writing to the campaign makes a deletion or suspension at the same moment conflict and retry.
    // With a plain read, a deletion could miss this contribution and never refund it.
    const campaign = await Campaign.findOneAndUpdate(
      { _id: campaign_id, status: 'approved' },
      { $set: { updatedAt: new Date() } },
      { returnDocument: 'after', session },
    );
    if (!campaign) throw new AppError(404, 'Campaign not found', 'NOT_FOUND');
    if (campaign.deadline <= new Date()) throw new AppError(409, 'This campaign has ended', 'CAMPAIGN_ENDED');
    if (await User.exists({ user_email: campaign.creator_email, status: 'suspended' }).session(session)) {
      throw new AppError(409, 'This campaign is not taking contributions right now', 'CREATOR_SUSPENDED');
    }
    if (contribution_amount < campaign.minimum_contribution) {
      throw new AppError(400, `The minimum contribution is ${campaign.minimum_contribution} credits`, 'BELOW_MINIMUM');
    }

    const { matchedCount } = await User.updateOne(
      { user_email: supporter.user_email, credits: { $gte: contribution_amount } },
      { $inc: { credits: -contribution_amount } },
      { session },
    );
    if (matchedCount === 0) throw new AppError(409, 'You do not have enough credits', 'INSUFFICIENT_CREDITS');

    const [contribution] = await Contribution.create(
      [{
        campaign_id: campaign._id,
        campaign_title: campaign.campaign_title,
        contribution_amount,
        supporter_email: supporter.user_email,
        supporter_name: supporter.display_name,
        creator_name: campaign.creator_name,
        creator_email: campaign.creator_email,
        request_id,
      }],
      { session },
    );
    await notify(
      {
        message: `${supporter.display_name} contributed ${contribution_amount} credits to "${campaign.campaign_title}".`,
        toEmail: campaign.creator_email,
        actionRoute: '/dashboard/creator-home',
      },
      session,
    );
    return contribution;
  });
}

export async function listSupporterContributions(supporterEmail: string, query: MyContributionsQuery) {
  const { status, page, limit } = query;
  const filter = { supporter_email: supporterEmail, ...(status && { status }) };
  const [data, total] = await Promise.all([
    // _id breaks ties, so a contribution never shows on two pages
    Contribution.find(filter).sort({ current_date: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
    Contribution.countDocuments(filter),
  ]);
  return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export const listContributionsToReview = (creatorEmail: string) =>
  Contribution.find({ creator_email: creatorEmail, status: 'pending' }).sort({ current_date: 1, _id: 1 });

/**
 * Approves or rejects a pending contribution to one of the creator's campaigns, and moves its credits.
 * While the creator or campaign is suspended it can only be rejected, so supporters can still be refunded.
 */
export async function reviewContribution(id: string, status: 'approved' | 'rejected', creatorEmail: string) {
  const { contribution, message } = await mongoose.connection.transaction(async (session) => {
    // Only a pending contribution matches, so its credits move once
    const contribution = await Contribution.findOneAndUpdate(
      { _id: id, creator_email: creatorEmail, status: 'pending' },
      { status },
      { returnDocument: 'after', session },
    );
    if (!contribution) {
      const current = await Contribution.findById(id).session(session);
      if (!current) throw new AppError(404, 'Contribution not found', 'NOT_FOUND');
      if (current.creator_email !== creatorEmail) {
        throw new AppError(403, 'This contribution is for someone else\'s campaign', 'FORBIDDEN');
      }
      throw new AppError(409, `This contribution was already ${current.status}`, 'ALREADY_REVIEWED');
    }

    const { campaign_id, campaign_title, contribution_amount, supporter_email } = contribution;
    if (status === 'approved') {
      const creator = await User.updateOne(
        { user_email: creatorEmail, status: 'active' },
        { $inc: { raised_credits: contribution_amount } },
        { session },
      );
      if (creator.matchedCount === 0) {
        throw new AppError(403, 'Your account is suspended, so you can only reject contributions', 'ACCOUNT_SUSPENDED');
      }
      const campaign = await Campaign.updateOne(
        { _id: campaign_id, status: { $ne: 'suspended' } },
        { $inc: { amount_raised: contribution_amount } },
        { session },
      );
      if (campaign.matchedCount === 0) {
        throw new AppError(409, 'This campaign is suspended, so you can only reject its contributions', 'CAMPAIGN_SUSPENDED');
      }
    } else {
      await User.updateOne({ user_email: supporter_email }, { $inc: { credits: contribution_amount } }, { session });
    }

    const refunded = status === 'rejected' ? ' Your credits were refunded.' : '';
    const message = `Your contribution of ${contribution_amount} credits to "${campaign_title}" was ${status}.${refunded}`;
    await notify({ message, toEmail: supporter_email, actionRoute: '/dashboard/my-contributions' }, session);
    return { contribution, message };
  });
  await sendEmail({
    to: contribution.supporter_email,
    subject: `Contribution ${status}`,
    html: `<p>${escapeHtml(message)}</p>`,
  });
  return contribution;
}
