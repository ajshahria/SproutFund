import { expect, test } from 'vitest';
import { Campaign } from '../src/models/Campaign';
import { addCampaign, addUser, call, inDays, useDatabase } from './helpers';

useDatabase();

const valid = () => ({
  campaign_title: 'Rooftop Garden', campaign_story: 'Vegetables for our block.', category: 'Community',
  funding_goal: 1500, minimum_contribution: 5, deadline: inDays(30).toISOString(),
  reward_info: 'A packet of seeds', campaign_image_url: 'https://i.ibb.co/x/garden.jpg',
});

test('a creator adds a campaign, which waits for approval', async () => {
  const res = await call('post', '/campaigns', await addUser('creator'), valid());
  expect(res.status).toBe(201);
  expect(res.body.data).toMatchObject({
    ...valid(), deadline: expect.any(String), status: 'pending', amount_raised: 0,
    creator_name: 'creator', creator_email: 'creator@example.com',
  });
});

test('status, amount raised and creator in the body are ignored', async () => {
  const res = await call('post', '/campaigns', await addUser('creator'), {
    ...valid(), status: 'approved', amount_raised: 900, creator_email: 'boss@example.com',
  });
  expect(res.body.data).toMatchObject({ status: 'pending', amount_raised: 0, creator_email: 'creator@example.com' });
});

test.each([
  ['a past deadline', { deadline: inDays(-1).toISOString() }],
  ['an empty deadline', { deadline: null }],
  ['a fractional goal', { funding_goal: 10.5 }],
  ['a minimum above the goal', { funding_goal: 100, minimum_contribution: 101 }],
  ['an unknown category', { category: 'Gambling' }],
  ['a blank title', { campaign_title: '   ' }],
  ['a script URL as image', { campaign_image_url: 'javascript:alert(1)' }],
])('%s is rejected with 400', async (_name, change) => {
  const res = await call('post', '/campaigns', await addUser('creator'), { ...valid(), ...change });
  expect(res.status).toBe(400);
  expect(await Campaign.countDocuments()).toBe(0);
});

test('a suspended creator cannot add campaigns', async () => {
  const res = await call('post', '/campaigns', await addUser('creator', 'creator', { status: 'suspended' }), valid());
  expect(res.status).toBe(403);
  expect(res.body.code).toBe('ACCOUNT_SUSPENDED');
});

test('details show approved campaigns, including ended ones, and hide the rest', async () => {
  const open = await addCampaign();
  const ended = await addCampaign({ deadline: inDays(-1) });
  expect((await call('get', `/campaigns/${open.id}`)).body.data._id).toBe(open.id);
  expect((await call('get', `/campaigns/${ended.id}`)).status).toBe(200);
  for (const status of ['pending', 'rejected', 'suspended']) {
    const hidden = await addCampaign({ status });
    expect((await call('get', `/campaigns/${hidden.id}`)).status).toBe(404);
  }
  expect((await call('get', '/campaigns/not-an-id')).status).toBe(400);
});

test('mine lists only my campaigns in every status, latest deadline first', async () => {
  await addCampaign({ campaign_title: 'Soon', deadline: inDays(5), status: 'pending' });
  await addCampaign({ campaign_title: 'Late', deadline: inDays(50), status: 'rejected' });
  await addCampaign({ campaign_title: 'Other', creator_email: 'someone@example.com' });
  const res = await call('get', '/campaigns/mine', await addUser('creator'));
  expect(res.body.data.map((c: { campaign_title: string }) => c.campaign_title)).toEqual(['Late', 'Soon']);
});

test('the owner can change title, story and reward, and nothing else', async () => {
  const campaign = await addCampaign();
  const res = await call('patch', `/campaigns/${campaign.id}`, await addUser('creator'), {
    campaign_title: 'New title', funding_goal: 5, status: 'suspended', amount_raised: 999,
  });
  expect(res.status).toBe(200);
  expect(res.body.data).toMatchObject({
    campaign_title: 'New title', campaign_story: 'Light for forty homes.', funding_goal: 1000, status: 'approved', amount_raised: 0,
  });
});

test('an update with nothing editable returns 400', async () => {
  const campaign = await addCampaign();
  expect((await call('patch', `/campaigns/${campaign.id}`, await addUser('creator'), { funding_goal: 5 })).status).toBe(400);
});

test('another creator cannot update the campaign, and a missing one gives 404', async () => {
  const campaign = await addCampaign();
  const other = await addUser('creator', 'other');
  expect((await call('patch', `/campaigns/${campaign.id}`, other, { campaign_title: 'Mine now' })).status).toBe(403);
  expect((await Campaign.findById(campaign.id))!.campaign_title).toBe('Solar Lamps');
  expect((await call('patch', '/campaigns/64b000000000000000000001', other, { campaign_title: 'X' })).status).toBe(404);
});
