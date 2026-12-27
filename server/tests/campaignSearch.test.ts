import { expect, test } from 'vitest';
import { addCampaign, addUser, call, inDays, useDatabase } from './helpers';

useDatabase();

const titles = async (query = '') => {
  const res = await call('get', `/campaigns${query}`);
  expect(res.status).toBe(200);
  return res.body.data.map((c: { campaign_title: string }) => c.campaign_title);
};

test('the public list has only approved campaigns that are still open', async () => {
  await addCampaign({ campaign_title: 'Open' });
  await addCampaign({ campaign_title: 'Ended', deadline: inDays(-1) });
  for (const status of ['pending', 'rejected', 'suspended']) await addCampaign({ campaign_title: status, status });
  expect(await titles()).toEqual(['Open']);
  expect(await titles('?status=pending')).toEqual(['Open']);
});

test('search matches title, story and creator name, ignoring case', async () => {
  await addCampaign({ campaign_title: 'Folk Songs' });
  await addCampaign({ campaign_title: 'B', campaign_story: 'We record folk singers.' });
  await addCampaign({ campaign_title: 'C', creator_name: 'Folkert' });
  await addCampaign({ campaign_title: 'D' });
  expect((await titles('?search=FOLK')).sort()).toEqual(['B', 'C', 'Folk Songs']);
});

test('search treats special characters as plain text', async () => {
  await addCampaign({ campaign_title: 'Save (the) Bees' });
  await addCampaign({ campaign_title: 'Other' });
  expect(await titles(`?search=${encodeURIComponent('(the)')}`)).toEqual(['Save (the) Bees']);
  expect(await titles(`?search=${encodeURIComponent('.*')}`)).toEqual([]);
  expect(await titles(`?search=${encodeURIComponent('(')}`)).toEqual(['Save (the) Bees']);
});

test('category, goal and deadline filters combine', async () => {
  await addCampaign({ campaign_title: 'Match', category: 'Art', funding_goal: 500, deadline: inDays(10) });
  await addCampaign({ campaign_title: 'Wrong category', category: 'Health', funding_goal: 500, deadline: inDays(10) });
  await addCampaign({ campaign_title: 'Too small', category: 'Art', funding_goal: 499, deadline: inDays(10) });
  await addCampaign({ campaign_title: 'Too big', category: 'Art', funding_goal: 801, deadline: inDays(10) });
  await addCampaign({ campaign_title: 'Too late', category: 'Art', funding_goal: 500, deadline: inDays(40) });
  const before = inDays(20).toISOString();
  expect(await titles(`?category=Art&minGoal=500&maxGoal=800&deadlineBefore=${before}`)).toEqual(['Match']);
});

test('sort orders the list', async () => {
  await addCampaign({ campaign_title: 'A', deadline: inDays(9), amount_raised: 5, funding_goal: 300 });
  await addCampaign({ campaign_title: 'B', deadline: inDays(3), amount_raised: 1, funding_goal: 900 });
  await addCampaign({ campaign_title: 'C', deadline: inDays(6), amount_raised: 9, funding_goal: 100 });
  expect(await titles()).toEqual(['C', 'B', 'A']);
  expect(await titles('?sort=newest')).toEqual(['C', 'B', 'A']);
  expect(await titles('?sort=ending_soon')).toEqual(['B', 'C', 'A']);
  expect(await titles('?sort=most_funded')).toEqual(['C', 'A', 'B']);
  expect(await titles('?sort=goal_low')).toEqual(['C', 'A', 'B']);
  expect(await titles('?sort=goal_high')).toEqual(['B', 'A', 'C']);
});

test('pages cover every campaign once and report the totals', async () => {
  for (let i = 0; i < 7; i += 1) await addCampaign({ campaign_title: `T${i}`, amount_raised: 0 });
  const seen: string[] = [];
  for (const page of [1, 2, 3]) {
    const res = await call('get', `/campaigns?sort=most_funded&limit=3&page=${page}`);
    expect(res.body.meta).toEqual({ page, limit: 3, total: 7, totalPages: 3 });
    seen.push(...res.body.data.map((c: { campaign_title: string }) => c.campaign_title));
  }
  expect(seen.sort()).toEqual(['T0', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6']);
});

test('no results gives an empty list with totals', async () => {
  const res = await call('get', '/campaigns?search=nothing');
  expect(res.body).toEqual({ data: [], meta: { page: 1, limit: 12, total: 0, totalPages: 0 } });
});

test.each(['page=0', 'page=x', 'limit=1000', 'category=Gambling', 'sort=random', 'minGoal=-1', 'deadlineBefore=soon', 'search[$ne]=x&page=-1'])(
  'a bad query (%s) returns 400',
  async (query) => {
    expect((await call('get', `/campaigns?${query}`)).status).toBe(400);
  },
);

test('top returns the 6 approved campaigns that raised the most', async () => {
  for (let i = 1; i <= 8; i += 1) await addCampaign({ campaign_title: `R${i}`, amount_raised: i });
  await addCampaign({ campaign_title: 'Hidden', amount_raised: 99, status: 'suspended' });
  const res = await call('get', '/campaigns/top');
  expect(res.body.data.map((c: { campaign_title: string }) => c.campaign_title)).toEqual(['R8', 'R7', 'R6', 'R5', 'R4', 'R3']);
});

test('an admin sees every campaign and can filter by status', async () => {
  const admin = await addUser('admin');
  await addCampaign({ campaign_title: 'P', status: 'pending' });
  await addCampaign({ campaign_title: 'S', status: 'suspended', deadline: inDays(-5) });
  expect((await call('get', '/campaigns/all', admin)).body.data).toHaveLength(2);
  const pending = await call('get', '/campaigns/all?status=pending', admin);
  expect(pending.body.data.map((c: { campaign_title: string }) => c.campaign_title)).toEqual(['P']);
  expect((await call('get', '/campaigns/all?status=nope', admin)).status).toBe(400);
});

test('a search with a null character returns 400', async () => {
  const res = await call('get', '/campaigns?search=%00');
  expect([res.status, res.body.code]).toEqual([400, 'VALIDATION_ERROR']);
});

test('a badly encoded URL returns 400', async () => {
  const res = await call('get', '/campaigns/%E0%A4%A');
  expect([res.status, res.body.code]).toEqual([400, 'BAD_REQUEST']);
});
