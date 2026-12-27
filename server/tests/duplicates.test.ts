import { expect, test } from 'vitest';
import { Campaign } from '../src/models/Campaign';
import { Contribution } from '../src/models/Contribution';
import { Notification } from '../src/models/Notification';
import { User } from '../src/models/User';
import { Withdrawal } from '../src/models/Withdrawal';
import { addCampaign, addUser, call, inDays, useDatabase } from './helpers';

useDatabase();

const ID = '3f0c5a1e9b7d4c2f8a6e1d0b5c4f3a2e';
const OTHER_ID = 'a2e3f4c5b0d1e6a8f2c4d7b9e1a5c0f3';

/** For each kind of request: who sends it, what they send, and what one request costs. */
const KINDS = {
  contribution: {
    path: '/contributions',
    setUp: async () => {
      const campaign = await addCampaign();
      return { user: await addUser('supporter', 'supporter', { credits: 100 }), body: { campaign_id: campaign.id, contribution_amount: 40 } };
    },
    count: () => Contribution.countDocuments(),
    balance: async () => (await User.findOne().orFail()).credits,
    once: 60,
    twice: 20,
  },
  withdrawal: {
    path: '/withdrawals',
    setUp: async () => ({
      user: await addUser('creator', 'creator', { raised_credits: 400 }),
      body: { withdrawal_credit: 200, payment_system: 'Bkash', account_number: '01700000000' },
    }),
    count: () => Withdrawal.countDocuments(),
    balance: async () => (await User.findOne().orFail()).reserved_credits,
    once: 200,
    twice: 400,
  },
  campaign: {
    path: '/campaigns',
    setUp: async () => ({
      user: await addUser('creator'),
      body: {
        campaign_title: 'Solar Lamps', campaign_story: 'Light for forty homes.', category: 'Technology', funding_goal: 1000,
        minimum_contribution: 10, deadline: inDays(30), reward_info: 'A photo update', campaign_image_url: 'https://example.com/solar.jpg',
      },
    }),
    count: () => Campaign.countDocuments(),
    balance: async () => 0,
    once: 0,
    twice: 0,
  },
};
const each = test.each(Object.keys(KINDS) as (keyof typeof KINDS)[]);

each('the same %s sent at once and again later counts once', async (kind) => {
  const { path, setUp, count, balance, once } = KINDS[kind];
  const { user, body } = await setUp();
  const send = () => call('post', path, user, { ...body, request_id: ID });
  const results = [...(await Promise.all([send(), send(), send()])), await send()];
  expect(results.map((r) => r.status)).toEqual([201, 201, 201, 201]);
  expect(new Set(results.map((r) => r.body.data._id)).size).toBe(1);
  expect(await count()).toBe(1);
  expect(await balance()).toBe(once);
});

each('two separate %s requests with the same details both count', async (kind) => {
  const { path, setUp, count, balance, twice } = KINDS[kind];
  const { user, body } = await setUp();
  for (const request_id of [ID, OTHER_ID]) {
    expect((await call('post', path, user, { ...body, request_id })).status).toBe(201);
  }
  expect(await count()).toBe(2);
  expect(await balance()).toBe(twice);
});

each('a refused %s can be sent again with the same ID', async (kind) => {
  const { path, setUp, count } = KINDS[kind];
  const { user, body } = await setUp();
  await User.updateOne({}, { status: 'suspended' });
  expect((await call('post', path, user, { ...body, request_id: ID })).status).toBe(403);
  await User.updateOne({}, { status: 'active' });
  expect((await call('post', path, user, { ...body, request_id: ID })).status).toBe(201);
  expect(await count()).toBe(1);
});

each('a %s with a malformed ID is refused', async (kind) => {
  const { path, setUp, count } = KINDS[kind];
  const { user, body } = await setUp();
  for (const request_id of ['short', { $ne: null }]) {
    expect((await call('post', path, user, { ...body, request_id })).status).toBe(400);
  }
  expect(await count()).toBe(0);
});

test('a repeated contribution succeeds even when the first one used up the credits', async () => {
  const { user, body } = await KINDS.contribution.setUp();
  const send = () => call('post', '/contributions', user, { ...body, contribution_amount: 100, request_id: ID });
  expect((await Promise.all([send(), send()])).map((r) => r.status)).toEqual([201, 201]);
  expect((await User.findOne().orFail()).credits).toBe(0);
  expect(await Notification.countDocuments()).toBe(1);
});

test('two people can use the same ID without seeing each other\'s contribution', async () => {
  const { user, body } = await KINDS.contribution.setUp();
  const other = await addUser('supporter', 'other', { credits: 100 });
  const mine = await call('post', '/contributions', user, { ...body, request_id: ID });
  const theirs = await call('post', '/contributions', other, { ...body, request_id: ID });
  expect(theirs.status).toBe(201);
  expect(theirs.body.data._id).not.toBe(mine.body.data._id);
});

test('visitors do not see the ID a campaign was sent with', async () => {
  const campaign = await addCampaign({ request_id: ID });
  for (const path of [`/campaigns/${campaign.id}`, '/campaigns', '/campaigns/top']) {
    const res = await call('get', path);
    expect(JSON.stringify(res.body)).toContain(campaign.id);
    expect(JSON.stringify(res.body)).not.toContain('request_id');
  }
});
