import { expect, test } from 'vitest';
import { Campaign } from '../src/models/Campaign';
import { Contribution } from '../src/models/Contribution';
import { Notification } from '../src/models/Notification';
import { User } from '../src/models/User';
import { createContribution } from '../src/services/contribution.service';
import { addCampaign, addUser, call, inDays, useDatabase } from './helpers';

useDatabase();

const creditsOf = async (name: string) => (await User.findOne({ user_email: `${name}@example.com` }).orFail()).credits;

const addContribution = (campaign: { id: string }, extra: object = {}) =>
  Contribution.create({
    campaign_id: campaign.id, campaign_title: 'Solar Lamps', contribution_amount: 40,
    supporter_email: 'supporter@example.com', supporter_name: 'supporter',
    creator_name: 'creator', creator_email: 'creator@example.com', ...extra,
  });

test('contributing holds the credits, saves a pending contribution and tells the creator', async () => {
  const supporter = await addUser('supporter', 'supporter', { credits: 100 });
  const campaign = await addCampaign();
  const res = await call('post', '/contributions', supporter, { campaign_id: campaign.id, contribution_amount: 40 });

  expect(res.status).toBe(201);
  expect(res.body.data).toMatchObject({
    campaign_id: campaign.id, campaign_title: 'Solar Lamps', contribution_amount: 40, status: 'pending',
    supporter_email: 'supporter@example.com', supporter_name: 'supporter',
    creator_email: 'creator@example.com', creator_name: 'creator',
  });
  expect(await creditsOf('supporter')).toBe(60);
  expect((await Campaign.findById(campaign.id).orFail()).amount_raised).toBe(0);
  const notifications = await Notification.find();
  expect(notifications).toHaveLength(1);
  expect(notifications[0]).toMatchObject({ toEmail: 'creator@example.com', actionRoute: '/dashboard/creator-home' });
  expect(notifications[0].message).toContain('40');
});

test('names, emails and status in the body are ignored', async () => {
  const supporter = await addUser('supporter', 'supporter', { credits: 100 });
  const campaign = await addCampaign();
  const res = await call('post', '/contributions', supporter, {
    campaign_id: campaign.id, contribution_amount: 40, status: 'approved',
    supporter_email: 'fake@example.com', creator_email: 'fake@example.com', campaign_title: 'Fake',
  });
  expect(res.body.data).toMatchObject({
    status: 'pending', supporter_email: 'supporter@example.com', creator_email: 'creator@example.com', campaign_title: 'Solar Lamps',
  });
});

test('the exact minimum and the whole balance are accepted', async () => {
  const supporter = await addUser('supporter', 'supporter', { credits: 10 });
  const campaign = await addCampaign();
  const res = await call('post', '/contributions', supporter, { campaign_id: campaign.id, contribution_amount: 10 });
  expect(res.status).toBe(201);
  expect(await creditsOf('supporter')).toBe(0);
});

test.each([
  ['a pending campaign', { status: 'pending' }, {}, 40, 404, 'NOT_FOUND'],
  ['a rejected campaign', { status: 'rejected' }, {}, 40, 404, 'NOT_FOUND'],
  ['a suspended campaign', { status: 'suspended' }, {}, 40, 404, 'NOT_FOUND'],
  ['an ended campaign', { deadline: inDays(-1) }, {}, 40, 409, 'CAMPAIGN_ENDED'],
  ['less than the minimum', {}, {}, 9, 400, 'BELOW_MINIMUM'],
  ['more than the balance', {}, {}, 101, 409, 'INSUFFICIENT_CREDITS'],
  ['a suspended supporter', {}, { status: 'suspended' }, 40, 403, 'ACCOUNT_SUSPENDED'],
])('refuses %s and changes nothing', async (_name, campaignExtra, userExtra, amount, status, code) => {
  const supporter = await addUser('supporter', 'supporter', { credits: 100, ...userExtra });
  const campaign = await addCampaign(campaignExtra);
  const res = await call('post', '/contributions', supporter, { campaign_id: campaign.id, contribution_amount: amount });
  expect([res.status, res.body.code]).toEqual([status, code]);
  expect(await creditsOf('supporter')).toBe(100);
  expect(await Contribution.countDocuments()).toBe(0);
  expect(await Notification.countDocuments()).toBe(0);
});

test('refuses a campaign that does not exist', async () => {
  const supporter = await addUser('supporter', 'supporter', { credits: 100 });
  const body = { campaign_id: '64b000000000000000000001', contribution_amount: 40 };
  expect((await call('post', '/contributions', supporter, body)).status).toBe(404);
});

test.each([
  ['a bad campaign id', { campaign_id: 'nope' }],
  ['a fraction', { contribution_amount: 10.5 }],
  ['a negative amount', { contribution_amount: -40 }],
  ['a text amount', { contribution_amount: '40' }],
])('rejects %s with 400', async (_name, extra) => {
  const supporter = await addUser('supporter', 'supporter', { credits: 100 });
  const campaign = await addCampaign();
  const body = { campaign_id: campaign.id, contribution_amount: 40, ...extra };
  expect((await call('post', '/contributions', supporter, body)).status).toBe(400);
  expect(await creditsOf('supporter')).toBe(100);
});

test('two contributions at once cannot spend the same credits', async () => {
  const supporter = await addUser('supporter', 'supporter', { credits: 50 });
  const campaigns = [await addCampaign(), await addCampaign()];
  const results = await Promise.all(
    campaigns.map((c) => call('post', '/contributions', supporter, { campaign_id: c.id, contribution_amount: 40 })),
  );
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  expect(await creditsOf('supporter')).toBe(10);
  expect(await Contribution.countDocuments()).toBe(1);
});

test('contributing while the campaign is deleted never loses credits', async () => {
  const supporter = await addUser('supporter', 'supporter', { credits: 1000 });
  const creator = await addUser('creator');
  for (let round = 0; round < 10; round++) {
    const campaign = await addCampaign();
    const [contributed, deleted] = await Promise.all([
      call('post', '/contributions', supporter, { campaign_id: campaign.id, contribution_amount: 40 }),
      call('delete', `/campaigns/${campaign.id}`, creator),
    ]);
    expect([201, 404]).toContain(contributed.status);
    expect(deleted.status).toBe(200);
    expect(await creditsOf('supporter')).toBe(1000);
    expect(await Contribution.countDocuments({ status: 'pending' })).toBe(0);
  }
});

test('/mine is newest first, 10 per page, and only shows my own', async () => {
  const supporter = await addUser('supporter');
  const campaign = await addCampaign();
  for (let i = 1; i <= 12; i++) await addContribution(campaign, { contribution_amount: i, current_date: inDays(i - 20) });
  await addContribution(campaign, { supporter_email: 'other@example.com' });

  const first = await call('get', '/contributions/mine', supporter);
  expect(first.body.meta).toEqual({ page: 1, limit: 10, total: 12, totalPages: 2 });
  expect(first.body.data.map((c: { contribution_amount: number }) => c.contribution_amount)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
  const second = await call('get', '/contributions/mine?page=2', supporter);
  expect(second.body.data.map((c: { contribution_amount: number }) => c.contribution_amount)).toEqual([2, 1]);
});

test('/mine filters by status and rejects unknown values', async () => {
  const supporter = await addUser('supporter');
  const campaign = await addCampaign();
  for (const status of ['pending', 'approved', 'rejected', 'refunded']) await addContribution(campaign, { status });
  const res = await call('get', '/contributions/mine?status=approved&limit=5', supporter);
  expect(res.body.data.map((c: { status: string }) => c.status)).toEqual(['approved']);
  expect(res.body.meta).toEqual({ page: 1, limit: 5, total: 1, totalPages: 1 });
  for (const query of ['status=paid', 'page=0', 'limit=51']) {
    expect((await call('get', `/contributions/mine?${query}`, supporter)).status).toBe(400);
  }
});

test('/review shows only pending contributions to my campaigns, oldest first', async () => {
  const creator = await addUser('creator');
  const campaign = await addCampaign();
  await addContribution(campaign, { contribution_amount: 2, current_date: inDays(-1) });
  await addContribution(campaign, { contribution_amount: 1, current_date: inDays(-2) });
  await addContribution(campaign, { status: 'approved' });
  await addContribution(campaign, { creator_email: 'other@example.com' });
  const res = await call('get', '/contributions/review', creator);
  expect(res.status).toBe(200);
  expect(res.body.data.map((c: { contribution_amount: number }) => c.contribution_amount)).toEqual([1, 2]);
});

// Each change happens after the supporter's request passed the login and role checks
test.each([
  ['suspended', { status: 'suspended' }, 'ACCOUNT_SUSPENDED'],
  ['made a creator', { role: 'creator' }, 'FORBIDDEN'],
])('a supporter who was just %s cannot contribute', async (_name, change, code) => {
  const supporter = await addUser('supporter', 'supporter', { credits: 100 });
  const campaign = await addCampaign();
  await User.updateOne({ _id: supporter.id }, change);
  await expect(createContribution({ campaign_id: campaign.id, contribution_amount: 40 }, supporter))
    .rejects.toMatchObject({ status: 403, code });
  expect(await creditsOf('supporter')).toBe(100);
  expect(await Contribution.countDocuments()).toBe(0);
});
