import type { Model } from 'mongoose';
import type { Role } from '../middleware/requireRole';
import { Campaign } from '../models/Campaign';
import { Contribution } from '../models/Contribution';
import { Payment } from '../models/Payment';
import { User } from '../models/User';

/** Adds up one field over the matching documents. */
async function sum<T>(model: Model<T>, field: string, match: Record<string, unknown> = {}): Promise<number> {
  const [result] = await model.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: `$${field}` } } }]);
  return result?.total ?? 0;
}

export async function getPublicStats() {
  const [campaigns, supporters, creditsRaised] = await Promise.all([
    Campaign.countDocuments({ status: 'approved' }),
    User.countDocuments({ role: 'supporter' }),
    sum(Campaign, 'amount_raised', { status: 'approved' }),
  ]);
  return { campaigns, supporters, creditsRaised };
}

async function getSupporterStats(supporter_email: string) {
  const [totalContributions, pendingContributions, totalAmountContributed] = await Promise.all([
    Contribution.countDocuments({ supporter_email }),
    Contribution.countDocuments({ supporter_email, status: 'pending' }),
    sum(Contribution, 'contribution_amount', { supporter_email, status: 'approved' }),
  ]);
  return { totalContributions, pendingContributions, totalAmountContributed };
}

async function getCreatorStats(creator_email: string) {
  const [totalCampaigns, activeCampaigns, totalRaised] = await Promise.all([
    Campaign.countDocuments({ creator_email }),
    Campaign.countDocuments({ creator_email, status: 'approved', deadline: { $gt: new Date() } }),
    // Not raised_credits, which drops after a withdrawal
    sum(Campaign, 'amount_raised', { creator_email }),
  ]);
  return { totalCampaigns, activeCampaigns, totalRaised };
}

async function getAdminStats() {
  const [totalSupporters, totalCreators, totalAvailableCredits, totalPaymentsProcessed] = await Promise.all([
    User.countDocuments({ role: 'supporter' }),
    User.countDocuments({ role: 'creator' }),
    sum(User, 'credits'),
    sum(Payment, 'amount_usd'),
  ]);
  return { totalSupporters, totalCreators, totalAvailableCredits, totalPaymentsProcessed };
}

export function getDashboardStats({ role, user_email }: { role: Role; user_email: string }) {
  if (role === 'admin') return getAdminStats();
  return role === 'creator' ? getCreatorStats(user_email) : getSupporterStats(user_email);
}
