import { expect, test } from 'vitest';
import { Contribution } from '../src/models/Contribution';
import { User } from '../src/models/User';
import { Withdrawal } from '../src/models/Withdrawal';
import { requestWithdrawal } from '../src/services/withdrawal.service';
import { addCampaign, addUser, call, inDays, useDatabase } from './helpers';

useDatabase();

const REQUEST = { withdrawal_credit: 200, payment_system: 'Bkash', account_number: '01700000000' };

const balance = async () => {
  const { credits, raised_credits, reserved_credits } = await User.findOne({ user_email: 'creator@example.com' }).orFail();
  return { credits, raised_credits, reserved_credits };
};

const addWithdrawal = (extra: object = {}) =>
  Withdrawal.create({ ...REQUEST, creator_email: 'creator@example.com', creator_name: 'creator', withdrawal_amount: 10, ...extra });

test('a request reserves the credits and the server works out the dollars', async () => {
  const creator = await addUser('creator', 'creator', { credits: 20, raised_credits: 500 });
  const res = await call('post', '/withdrawals', creator, {
    ...REQUEST, withdrawal_credit: 240, account_number: ' 01700000000 ',
    withdrawal_amount: 9999, status: 'approved', creator_email: 'fake@example.com', creator_name: 'Fake',
  });
  expect(res.status).toBe(201);
  expect(res.body.data).toMatchObject({
    withdrawal_credit: 240, withdrawal_amount: 12, status: 'pending', payment_system: 'Bkash',
    account_number: '01700000000', creator_email: 'creator@example.com', creator_name: 'creator',
  });
  expect(await balance()).toEqual({ credits: 20, raised_credits: 500, reserved_credits: 240 });
});

test.each([
  ['exactly 200 available', { raised_credits: 200 }, 200],
  ['a small request once 200 are available', { raised_credits: 200 }, 20],
  ['everything that is not reserved', { raised_credits: 600, reserved_credits: 200 }, 400],
])('accepts %s', async (_name, extra, withdrawal_credit) => {
  const creator = await addUser('creator', 'creator', extra);
  expect((await call('post', '/withdrawals', creator, { ...REQUEST, withdrawal_credit })).status).toBe(201);
});

test.each([
  ['fewer than 200 available', { raised_credits: 199 }, 20, 409, 'INSUFFICIENT_CREDITS'],
  ['fewer than 200 after reserved credits', { raised_credits: 380, reserved_credits: 200 }, 20, 409, 'INSUFFICIENT_CREDITS'],
  ['more than is available', { raised_credits: 300 }, 320, 409, 'INSUFFICIENT_CREDITS'],
  ['signup or bought credits', { credits: 1000 }, 200, 409, 'INSUFFICIENT_CREDITS'],
  ['a suspended creator', { raised_credits: 500, status: 'suspended' }, 200, 403, 'ACCOUNT_SUSPENDED'],
])('refuses %s and changes nothing', async (_name, extra, withdrawal_credit, status, code) => {
  const creator = await addUser('creator', 'creator', extra);
  const before = await balance();
  const res = await call('post', '/withdrawals', creator, { ...REQUEST, withdrawal_credit });
  expect([res.status, res.body.code]).toEqual([status, code]);
  expect(await balance()).toEqual(before);
  expect(await Withdrawal.countDocuments()).toBe(0);
});

test.each([
  ['credits that are not a multiple of 20', { withdrawal_credit: 210 }],
  ['zero credits', { withdrawal_credit: 0 }],
  ['negative credits', { withdrawal_credit: -200 }],
  ['text credits', { withdrawal_credit: '200' }],
  ['an unknown payment system', { payment_system: 'PayPal' }],
  ['a blank account number', { account_number: '  ' }],
])('rejects %s with 400', async (_name, extra) => {
  const creator = await addUser('creator', 'creator', { raised_credits: 500 });
  expect((await call('post', '/withdrawals', creator, { ...REQUEST, ...extra })).status).toBe(400);
  expect((await balance()).reserved_credits).toBe(0);
});

test('two requests at once cannot reserve the same credits', async () => {
  const creator = await addUser('creator', 'creator', { raised_credits: 300 });
  const results = await Promise.all([1, 2].map(() => call('post', '/withdrawals', creator, REQUEST)));
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  expect((await balance()).reserved_credits).toBe(200);
  expect(await Withdrawal.countDocuments()).toBe(1);
});

test('a request blocks the owner from deleting a campaign those credits came from', async () => {
  const creator = await addUser('creator', 'creator', { raised_credits: 200 });
  const campaign = await addCampaign({ amount_raised: 200 });
  await Contribution.create({
    campaign_id: campaign.id, campaign_title: campaign.campaign_title, contribution_amount: 200, status: 'approved',
    supporter_email: 'supporter@example.com', supporter_name: 'supporter', creator_name: 'creator', creator_email: 'creator@example.com',
  });
  const [requested, deleted] = await Promise.all([
    call('post', '/withdrawals', creator, REQUEST),
    call('delete', `/campaigns/${campaign.id}`, creator),
  ]);
  // Whichever is first wins; the other must be refused
  expect([[201, 409], [409, 200]]).toContainEqual([requested.status, deleted.status]);
  const { raised_credits, reserved_credits } = await balance();
  expect(raised_credits).toBeGreaterThanOrEqual(reserved_credits);
});

test('/mine shows only my withdrawals, newest first, with a status filter', async () => {
  const creator = await addUser('creator');
  await addWithdrawal({ withdrawal_credit: 20, withdraw_date: inDays(-3), status: 'approved' });
  await addWithdrawal({ withdrawal_credit: 40, withdraw_date: inDays(-1) });
  await addWithdrawal({ creator_email: 'other@example.com' });
  const credits = async (query = '') =>
    (await call('get', `/withdrawals/mine${query}`, creator)).body.data.map((w: { withdrawal_credit: number }) => w.withdrawal_credit);
  expect(await credits()).toEqual([40, 20]);
  expect(await credits('?status=approved')).toEqual([20]);
  expect((await call('get', '/withdrawals/mine?status=paid', creator)).status).toBe(400);
});

test('/pending shows every pending request to an admin, oldest first', async () => {
  const admin = await addUser('admin');
  await addWithdrawal({ withdrawal_credit: 40, withdraw_date: inDays(-1) });
  await addWithdrawal({ withdrawal_credit: 20, withdraw_date: inDays(-2), creator_email: 'other@example.com' });
  await addWithdrawal({ status: 'approved' });
  const res = await call('get', '/withdrawals/pending', admin);
  expect(res.status).toBe(200);
  expect(res.body.data.map((w: { withdrawal_credit: number }) => w.withdrawal_credit)).toEqual([20, 40]);
});

// Each change happens after the creator's request passed the login and role checks
test.each([
  ['suspended', { status: 'suspended' }, 'ACCOUNT_SUSPENDED'],
  ['made a supporter', { role: 'supporter' }, 'FORBIDDEN'],
])('a creator who was just %s cannot withdraw', async (_name, change, code) => {
  const creator = await addUser('creator', 'creator', { raised_credits: 500 });
  await User.updateOne({ _id: creator.id }, change);
  await expect(requestWithdrawal({ ...REQUEST, withdrawal_credit: 200 } as never, creator))
    .rejects.toMatchObject({ status: 403, code });
  expect((await User.findById(creator.id).orFail()).reserved_credits).toBe(0);
  expect(await Withdrawal.countDocuments()).toBe(0);
});
