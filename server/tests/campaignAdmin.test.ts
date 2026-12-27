import mongoose from 'mongoose';
import { beforeEach, expect, test, vi } from 'vitest';
import { Campaign } from '../src/models/Campaign';
import { Contribution } from '../src/models/Contribution';
import { Notification } from '../src/models/Notification';
import { User } from '../src/models/User';
import * as email from '../src/services/email.service';
import { addCampaign, addUser, call, inDays, useDatabase } from './helpers';

useDatabase();

const sendEmail = vi.spyOn(email, 'sendEmail');
beforeEach(() => { sendEmail.mockReset().mockResolvedValue(); });

const setStatus = async (id: string, status: string, admin?: { id: string }) =>
  call('patch', `/campaigns/${id}/status`, admin ?? (await User.findOne({ role: 'admin' })) ?? (await addUser('admin')), { status });

const contribute = (campaign: { id: string; campaign_title: string }, supporter: string, amount: number, status: string) =>
  Contribution.create({
    campaign_id: campaign.id, campaign_title: campaign.campaign_title, contribution_amount: amount,
    supporter_email: `${supporter}@example.com`, supporter_name: supporter,
    creator_name: 'creator', creator_email: 'creator@example.com', status,
  });
const user = (name: string) => User.findOne({ user_email: `${name}@example.com` }).lean();

/** One campaign with 300 approved and 90 pending credits from two supporters. */
async function fundedCampaign(creatorCredits: object) {
  const creator = await addUser('creator', 'creator', creatorCredits);
  await addUser('supporter', 'ana', { credits: 10 });
  await addUser('supporter', 'ben', { credits: 0 });
  const campaign = await addCampaign({ amount_raised: 300 });
  await contribute(campaign, 'ana', 100, 'approved');
  await contribute(campaign, 'ana', 40, 'pending');
  await contribute(campaign, 'ben', 200, 'approved');
  await contribute(campaign, 'ben', 50, 'pending');
  await contribute(campaign, 'ben', 70, 'rejected');
  return { campaign, creator };
}

// --- Status

test.each([
  ['pending', 'approved'], ['pending', 'rejected'], ['approved', 'suspended'], ['suspended', 'approved'],
])('%s can become %s, and the creator is told by notification and email', async (from, to) => {
  const campaign = await addCampaign({ status: from });
  const res = await setStatus(campaign.id, to);
  expect(res.status).toBe(200);
  expect(res.body.data.status).toBe(to);
  expect(await Notification.find().lean()).toMatchObject([
    { toEmail: 'creator@example.com', actionRoute: '/dashboard/my-campaigns', message: expect.stringContaining('Solar Lamps') },
  ]);
  expect(sendEmail).toHaveBeenCalledTimes(1);
  expect(sendEmail.mock.calls[0][0].to).toBe('creator@example.com');
});

test.each([
  ['approved', 'approved'], ['approved', 'rejected'], ['pending', 'suspended'], ['rejected', 'approved'], ['suspended', 'rejected'],
])('%s cannot become %s', async (from, to) => {
  const campaign = await addCampaign({ status: from });
  const res = await setStatus(campaign.id, to);
  expect(res.status).toBe(409);
  expect((await Campaign.findById(campaign.id))!.status).toBe(from);
  expect(await Notification.countDocuments()).toBe(0);
  expect(sendEmail).not.toHaveBeenCalled();
});

test('approving twice at once notifies once', async () => {
  const admin = await addUser('admin');
  const campaign = await addCampaign({ status: 'pending' });
  const results = await Promise.all([setStatus(campaign.id, 'approved', admin), setStatus(campaign.id, 'approved', admin)]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  expect(await Notification.countDocuments()).toBe(1);
});

test('a missing campaign gives 404 and "pending" is not a choice', async () => {
  expect((await setStatus('64b000000000000000000001', 'approved')).status).toBe(404);
  expect((await setStatus((await addCampaign()).id, 'pending')).status).toBe(400);
});

test('HTML in a title is escaped in the email', async () => {
  const campaign = await addCampaign({ status: 'pending', campaign_title: '<img src=x>' });
  await setStatus(campaign.id, 'approved');
  expect(sendEmail.mock.calls[0][0].html).not.toContain('<img');
});

// --- Deletion

test('an owner deleting a campaign returns every approved and pending credit', async () => {
  const { campaign, creator } = await fundedCampaign({ credits: 20, raised_credits: 500 });
  const res = await call('delete', `/campaigns/${campaign.id}`, creator);
  expect(res.status).toBe(200);
  expect(await Campaign.countDocuments()).toBe(0);
  expect((await user('ana'))!.credits).toBe(150);
  expect((await user('ben'))!.credits).toBe(250);
  expect(await user('creator')).toMatchObject({ credits: 20, raised_credits: 200 });
  const statuses = (await Contribution.find().sort('contribution_amount').lean()).map((c) => [c.contribution_amount, c.status]);
  expect(statuses).toEqual([[40, 'refunded'], [50, 'refunded'], [70, 'rejected'], [100, 'refunded'], [200, 'refunded']]);
  expect(await Notification.countDocuments()).toBe(0);
});

test('an owner is stopped when the credits were withdrawn or are reserved', async () => {
  const { campaign, creator } = await fundedCampaign({ raised_credits: 400, reserved_credits: 101 });
  const res = await call('delete', `/campaigns/${campaign.id}`, creator);
  expect(res.status).toBe(409);
  expect(res.body.code).toBe('CREDITS_WITHDRAWN');
  expect(await Campaign.countDocuments()).toBe(1);
  expect((await user('ana'))!.credits).toBe(10);
  expect((await user('creator'))!.raised_credits).toBe(400);
  expect(await Contribution.countDocuments({ status: 'refunded' })).toBe(0);
});

test('an owner can delete when the available credits exactly cover the refund', async () => {
  const { campaign, creator } = await fundedCampaign({ raised_credits: 400, reserved_credits: 100 });
  expect((await call('delete', `/campaigns/${campaign.id}`, creator)).status).toBe(200);
  expect(await user('creator')).toMatchObject({ raised_credits: 100, reserved_credits: 100 });
});

test('an admin can always delete, and raised credits never drop below reserved', async () => {
  const { campaign } = await fundedCampaign({ raised_credits: 350, reserved_credits: 200 });
  const res = await call('delete', `/campaigns/${campaign.id}`, await addUser('admin'));
  expect(res.status).toBe(200);
  expect((await user('ana'))!.credits).toBe(150);
  expect((await user('ben'))!.credits).toBe(250);
  expect(await user('creator')).toMatchObject({ raised_credits: 200, reserved_credits: 200 });
  expect(await Notification.find().lean()).toMatchObject([{ toEmail: 'creator@example.com' }]);
  expect(sendEmail).toHaveBeenCalledTimes(1);
});

test('deleting twice at once refunds once', async () => {
  const { campaign, creator } = await fundedCampaign({ raised_credits: 1000 });
  const results = await Promise.all([1, 2].map(() => call('delete', `/campaigns/${campaign.id}`, creator)));
  expect(results.map((r) => r.status).sort()).toEqual([200, 404]);
  expect((await user('ana'))!.credits).toBe(150);
  expect((await user('creator'))!.raised_credits).toBe(700);
});

test('a failure half way through changes nothing', async () => {
  const { campaign, creator } = await fundedCampaign({ raised_credits: 500 });
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const broken = vi.spyOn(Campaign, 'deleteOne').mockImplementation(() => { throw new Error('disk full'); });
  expect((await call('delete', `/campaigns/${campaign.id}`, creator)).status).toBe(500);
  broken.mockRestore();
  log.mockRestore();
  expect((await user('ana'))!.credits).toBe(10);
  expect((await user('creator'))!.raised_credits).toBe(500);
  expect(await Contribution.countDocuments({ status: 'refunded' })).toBe(0);
});

test('another creator cannot delete the campaign', async () => {
  const campaign = await addCampaign();
  expect((await call('delete', `/campaigns/${campaign.id}`, await addUser('creator', 'other'))).status).toBe(403);
  expect(await Campaign.countDocuments()).toBe(1);
});

test('deletion can join a larger transaction', async () => {
  const { deleteCampaignInSession } = await import('../src/services/campaign.service');
  const { campaign } = await fundedCampaign({ raised_credits: 500 });
  await expect(mongoose.connection.transaction(async (session) => {
    await deleteCampaignInSession(campaign.id, { role: 'admin', user_email: 'admin@example.com' }, session);
    throw new Error('abort');
  })).rejects.toThrow('abort');
  expect(await Campaign.countDocuments()).toBe(1);
  expect((await user('ana'))!.credits).toBe(10);
});

/** The creator raised these credits, then withdrew some. */
async function twoCampaigns(raisedByA: number, raisedByB: number, withdrawn: number) {
  const admin = await addUser('admin');
  const creator = await addUser('creator', 'creator', { raised_credits: raisedByA + raisedByB - withdrawn });
  await addUser('supporter', 'ana');
  await addUser('supporter', 'ben');
  const a = await addCampaign({ amount_raised: raisedByA });
  const b = await addCampaign({ amount_raised: raisedByB });
  await contribute(a, 'ana', raisedByA, 'approved');
  if (raisedByB) await contribute(b, 'ben', raisedByB, 'approved');
  return { admin, creator, a, b };
}

test.each([
  [200, 200, 0, 200],
  [200, 200, 100, 200],
  [200, 200, 200, 200],
  [200, 0, 200, 0],
])('an admin deleting A (raised %i, B raised %i, %i withdrawn) leaves %i raised credits', async (raisedByA, raisedByB, withdrawn, left) => {
  const { admin, a } = await twoCampaigns(raisedByA, raisedByB, withdrawn);
  expect((await call('delete', `/campaigns/${a.id}`, admin)).status).toBe(200);
  expect((await user('creator'))!.raised_credits).toBe(left);
  expect((await user('ana'))!.credits).toBe(raisedByA);
  expect((await user('ben'))!.credits).toBe(0);
});

test('credits from another campaign can still be withdrawn after an admin deletes a paid-out one', async () => {
  const { admin, creator, a } = await twoCampaigns(200, 200, 200);
  await call('delete', `/campaigns/${a.id}`, admin);
  const res = await call('post', '/withdrawals', creator, {
    withdrawal_credit: 200, payment_system: 'Bkash', account_number: '01700000000',
  });
  expect(res.status).toBe(201);
});

test('an approval at the same moment as an admin deletion is still counted', async () => {
  const { admin, creator, b } = await twoCampaigns(200, 200, 200);
  for (let round = 1; round <= 5; round++) {
    // The oldest campaign, because payouts come from the oldest first
    const paidOut = await addCampaign({ amount_raised: 200, createdAt: inDays(-1) });
    await contribute(paidOut, 'ana', 200, 'approved');
    const pending = await contribute(b, 'ben', 100, 'pending');
    const results = await Promise.all([
      call('patch', `/contributions/${pending.id}/approve`, creator),
      call('delete', `/campaigns/${paidOut.id}`, admin),
    ]);
    expect(results.map((r) => r.status)).toEqual([200, 200]);
    expect((await user('creator'))!.raised_credits).toBe(200 + 100 * round);
  }
});
