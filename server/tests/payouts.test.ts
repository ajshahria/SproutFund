import { expect, test } from 'vitest';
import { User } from '../src/models/User';
import { addCampaign, addUser, call, useDatabase } from './helpers';

useDatabase();

type Account = { id: string };

/** Moves credits through the API only. Campaigns are created in order, so A is the oldest. */
async function setUp() {
  const admin = await addUser('admin');
  const creator = await addUser('creator');
  const supporter = await addUser('supporter', 'supporter', { credits: 1000 });

  const fund = async (amount: number, campaign?: Account) => {
    const target = campaign ?? (await addCampaign());
    const res = await call('post', '/contributions', supporter, { campaign_id: target.id, contribution_amount: amount });
    expect((await call('patch', `/contributions/${res.body.data._id}/approve`, creator)).status).toBe(200);
    return target;
  };
  const request = (withdrawal_credit: number) =>
    call('post', '/withdrawals', creator, { withdrawal_credit, payment_system: 'Bkash', account_number: '01700000000' });
  const payOut = async (id: string) =>
    expect((await call('patch', `/withdrawals/${id}/approve`, admin)).status).toBe(200);
  const withdraw = async (credits: number) => payOut((await request(credits)).body.data._id);
  const remove = async (user: Account, campaign: Account) =>
    expect((await call('delete', `/campaigns/${campaign.id}`, user)).status).toBe(200);
  const raised = async () => (await User.findById(creator.id).orFail()).raised_credits;

  return { admin, creator, fund, request, payOut, withdraw, remove, raised };
}

test('credits refunded by an admin deletion cannot be withdrawn because of an older payout', async () => {
  const { admin, fund, request, withdraw, remove, raised } = await setUp();
  await fund(200);
  await withdraw(200);
  const b = await fund(200);
  await remove(admin, b);
  expect(await raised()).toBe(0);
  expect((await request(200)).status).toBe(409);
});

test.each([
  ['A', 100], // 200 of A was paid out, so B keeps the 100 it has left
  ['B', 0], // only 100 of B was paid out, so its other 100 goes back
])('a payout that covers A and half of B: deleting %s leaves %i', async (name, left) => {
  const { admin, fund, withdraw, remove, raised } = await setUp();
  const campaigns: Record<string, Account> = { A: await fund(200), B: await fund(200) };
  await withdraw(300);
  await remove(admin, campaigns[name]);
  expect(await raised()).toBe(left);
});

test('a payout for a campaign deleted before it was paid is not blamed on a newer campaign', async () => {
  const { admin, fund, request, payOut, remove, raised } = await setUp();
  const a = await fund(200);
  const waiting = await request(200);
  await remove(admin, a);
  const b = await fund(200);
  await payOut(waiting.body.data._id);
  expect(await raised()).toBe(200);
  await remove(admin, b);
  expect(await raised()).toBe(0);
});

test.each([
  ['B', 200],
  ['C', 0],
])('when an owner deletes paid-out A using the credits of B, deleting %s then leaves %i', async (name, left) => {
  const { admin, creator, fund, withdraw, remove, raised } = await setUp();
  const a = await fund(200);
  await withdraw(200);
  const b = await fund(200);
  await remove(creator, a);
  expect(await raised()).toBe(0);
  const campaigns: Record<string, Account> = { B: b, C: await fund(200) };
  await remove(admin, campaigns[name]);
  expect(await raised()).toBe(left);
});

test('credits raised after a payout by the same campaign go back when it is deleted', async () => {
  const { admin, fund, withdraw, remove, raised } = await setUp();
  const a = await fund(200);
  await withdraw(200);
  await fund(60, a);
  await remove(admin, a);
  expect(await raised()).toBe(0);
});

test('visitors do not see how much of a campaign was paid out', async () => {
  const { fund, withdraw } = await setUp();
  const a = await fund(200);
  await withdraw(200);
  for (const path of [`/campaigns/${a.id}`, '/campaigns', '/campaigns/top']) {
    const res = await call('get', path);
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).toContain(a.id);
    expect(JSON.stringify(res.body)).not.toContain('withdrawn_credits');
  }
});
