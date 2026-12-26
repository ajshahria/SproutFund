import { expect, test } from 'vitest';
import { Contribution } from '../src/models/Contribution';
import { Payment } from '../src/models/Payment';
import { addCampaign, addUser, call, inDays, useDatabase } from './helpers';

useDatabase();

test('/stats/public counts approved campaigns, supporters and credits raised', async () => {
  await addUser('supporter', 'one');
  await addUser('supporter', 'two');
  await addUser('creator');
  await addUser('admin');
  await addCampaign({ amount_raised: 100 });
  await addCampaign({ amount_raised: 50, deadline: inDays(-1) });
  await addCampaign({ amount_raised: 7, status: 'suspended' });
  await addCampaign({ status: 'pending' });
  const res = await call('get', '/stats/public');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ data: { campaigns: 2, supporters: 2, creditsRaised: 150 } });
});

test('a supporter sees their own contribution numbers', async () => {
  const supporter = await addUser('supporter');
  const campaign = await addCampaign();
  const add = (contribution_amount: number, status: string, supporter_email = 'supporter@example.com') =>
    Contribution.create({
      campaign_id: campaign.id, campaign_title: 'Solar Lamps', contribution_amount, status, supporter_email,
      supporter_name: 'x', creator_name: 'creator', creator_email: 'creator@example.com',
    });
  await add(10, 'approved');
  await add(20, 'approved');
  await add(40, 'pending');
  await add(80, 'rejected');
  await add(160, 'refunded');
  await add(320, 'approved', 'other@example.com');
  const res = await call('get', '/stats/dashboard', supporter);
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ data: { totalContributions: 5, pendingContributions: 1, totalAmountContributed: 30 } });
});

test('a creator sees their own campaign numbers', async () => {
  const creator = await addUser('creator');
  await addCampaign({ amount_raised: 100 });
  await addCampaign({ amount_raised: 50, deadline: inDays(-1) });
  await addCampaign({ status: 'pending' });
  await addCampaign({ amount_raised: 999, creator_email: 'other@example.com' });
  const res = await call('get', '/stats/dashboard', creator);
  expect(res.body).toEqual({ data: { totalCampaigns: 3, activeCampaigns: 1, totalRaised: 150 } });
});

test('an admin sees the platform numbers', async () => {
  const admin = await addUser('admin');
  await addUser('supporter', 'one', { credits: 50 });
  await addUser('supporter', 'two', { credits: 30 });
  await addUser('creator', 'creator', { credits: 20, raised_credits: 500 });
  for (const [stripe_session_id, amount_usd] of [['cs_1', 10], ['cs_2', 25]] as const) {
    await Payment.create({ user_email: 'one@example.com', user_name: 'one', credits: 100, amount_usd, stripe_session_id });
  }
  const res = await call('get', '/stats/dashboard', admin);
  expect(res.body).toEqual({
    data: { totalSupporters: 2, totalCreators: 1, totalAvailableCredits: 100, totalPaymentsProcessed: 35 },
  });
});

test('everything is zero when there is no data', async () => {
  const zeros = async (user?: { id: string }) =>
    Object.values((await call('get', user ? '/stats/dashboard' : '/stats/public', user)).body.data);
  expect(await zeros()).toEqual([0, 0, 0]);
  expect(await zeros(await addUser('creator'))).toEqual([0, 0, 0]);
  expect(await zeros(await addUser('supporter'))).toEqual([0, 0, 0]);
  expect(await zeros(await addUser('admin'))).toEqual([1, 1, 0, 0]);
});
