import { beforeEach, expect, test, vi } from 'vitest';
import { Campaign } from '../src/models/Campaign';
import { Contribution } from '../src/models/Contribution';
import { SignupGrant } from '../src/models/SignupGrant';
import { User } from '../src/models/User';
import { Withdrawal } from '../src/models/Withdrawal';
import { addCampaign, addUser, call, useDatabase } from './helpers';

const deleteUser = vi.hoisted(() => vi.fn());

// Stands in for Google's servers: the "token" is the JSON of its own claims
vi.mock('../src/config/firebase', () => ({
  firebaseAuth: () => ({ deleteUser, verifyIdToken: async (token: string) => JSON.parse(token) }),
}));

useDatabase();
beforeEach(() => deleteUser.mockReset().mockResolvedValue(undefined));

const signUp = (email: string, uid: string) =>
  call('post', '/auth/session', null, { idToken: JSON.stringify({ uid, email, name: 'Rina Das' }), role: 'supporter' });

const addContribution = (campaign: { id: string }, status: string, contribution_amount: number, supporter = 'supporter') =>
  Contribution.create({
    campaign_id: campaign.id, campaign_title: 'Solar Lamps', contribution_amount, status,
    supporter_email: `${supporter}@example.com`, supporter_name: supporter,
    creator_name: 'creator', creator_email: 'creator@example.com',
  });

const addWithdrawal = (status: string) =>
  Withdrawal.create({
    creator_email: 'creator@example.com', creator_name: 'creator', withdrawal_credit: 200, withdrawal_amount: 10,
    payment_system: 'Bkash', account_number: '01700000000', status,
  });

const statuses = async () => (await Contribution.find().sort('contribution_amount')).map((c) => c.status);

test('an admin sees every user, newest first', async () => {
  await addUser('supporter');
  await addUser('creator');
  const admin = await addUser('admin');
  const res = await call('get', '/users', admin);
  expect(res.status).toBe(200);
  expect(res.body.data.map((u: { role: string }) => u.role)).toEqual(['admin', 'creator', 'supporter']);
});

test('changing a role and a status', async () => {
  const admin = await addUser('admin');
  const user = await addUser('supporter');
  const role = await call('patch', `/users/${user.id}/role`, admin, { role: 'creator', credits: 9999 });
  expect(role.status).toBe(200);
  expect(role.body.data).toMatchObject({ _id: user.id, role: 'creator', credits: 0 });
  for (const status of ['suspended', 'active']) {
    const res = await call('patch', `/users/${user.id}/status`, admin, { status });
    expect([res.status, res.body.data.status]).toEqual([200, status]);
  }
});

test('unknown roles and statuses are rejected with 400', async () => {
  const admin = await addUser('admin');
  const user = await addUser('supporter');
  expect((await call('patch', `/users/${user.id}/role`, admin, { role: 'owner' })).status).toBe(400);
  expect((await call('patch', `/users/${user.id}/status`, admin, { status: 'banned' })).status).toBe(400);
});

test('a creator with campaigns or a pending withdrawal keeps their role', async () => {
  const admin = await addUser('admin');
  const creator = await addUser('creator');
  const change = (role: string) => call('patch', `/users/${creator.id}/role`, admin, { role });
  const campaign = await addCampaign();
  expect((await change('supporter')).body.code).toBe('CREATOR_HAS_CAMPAIGNS');
  expect((await change('creator')).status).toBe(200); // no change, nothing to block
  await campaign.deleteOne();
  const withdrawal = await addWithdrawal('pending');
  const blocked = await change('admin');
  expect([blocked.status, blocked.body.code]).toEqual([409, 'WITHDRAWAL_PENDING']);
  expect((await User.findById(creator.id).orFail()).role).toBe('creator');
  await withdrawal.updateOne({ status: 'approved' });
  expect((await change('supporter')).status).toBe(200);
});

test('an admin cannot change, suspend or remove their own account', async () => {
  const admin = await addUser('admin');
  for (const res of [
    await call('patch', `/users/${admin.id}/role`, admin, { role: 'supporter' }),
    await call('patch', `/users/${admin.id}/status`, admin, { status: 'suspended' }),
    await call('delete', `/users/${admin.id}`, admin),
    await call('delete', `/users/${admin.id.toUpperCase()}`, admin), // the same ID to MongoDB
  ]) {
    expect([res.status, res.body.code]).toEqual([409, 'OWN_ACCOUNT']);
  }
  expect(await User.findById(admin.id)).toMatchObject({ role: 'admin', status: 'active' });
  expect(deleteUser).not.toHaveBeenCalled();
});

test('an unknown user is 404 on every route', async () => {
  const admin = await addUser('admin');
  const path = '/users/64b000000000000000000001';
  expect((await call('patch', `${path}/role`, admin, { role: 'creator' })).status).toBe(404);
  expect((await call('patch', `${path}/status`, admin, { status: 'active' })).status).toBe(404);
  expect((await call('delete', path, admin)).status).toBe(404);
});

test('a removed user cannot use an old token, and gets no credits by registering again', async () => {
  const admin = await addUser('admin');
  const first = (await signUp('rina@example.com', 'uid-1')).body.data.user;
  expect(first.credits).toBe(50);
  const user = { id: first._id };

  const removed = await call('delete', `/users/${user.id}`, admin);
  expect(removed.status).toBe(200);
  expect(removed.body).toEqual({ data: { _id: user.id } });
  expect(deleteUser).toHaveBeenCalledExactlyOnceWith('uid-1');
  expect((await call('get', '/users/me', user)).status).toBe(401);

  const again = await signUp('rina@example.com', 'uid-2');
  expect(again.body.data.user).toMatchObject({ user_email: 'rina@example.com', credits: 0 });
  expect((await call('get', '/users/me', user)).status).toBe(401);
  expect(await SignupGrant.countDocuments()).toBe(1);
});

test('removing a creator refunds supporters and clears pending withdrawals', async () => {
  const admin = await addUser('admin');
  const creator = await addUser('creator', 'creator', { raised_credits: 300, reserved_credits: 200 });
  await addUser('supporter', 'supporter', { credits: 5 });
  await addUser('supporter', 'other');
  const [one, two, foreign] = [await addCampaign(), await addCampaign({ status: 'suspended' }), await addCampaign({ creator_email: 'someone@example.com' })];
  await addContribution(one, 'approved', 10);
  await addContribution(one, 'rejected', 20);
  await addContribution(two, 'pending', 30);
  await addContribution(two, 'approved', 40, 'other');
  await addWithdrawal('pending');
  await addWithdrawal('approved');

  expect((await call('delete', `/users/${creator.id}`, admin)).status).toBe(200);
  expect((await Campaign.find()).map((c) => c.id)).toEqual([foreign.id]);
  expect(await statuses()).toEqual(['refunded', 'rejected', 'refunded', 'refunded']);
  expect((await User.findOne({ display_name: 'supporter' }).orFail()).credits).toBe(45);
  expect((await User.findOne({ display_name: 'other' }).orFail()).credits).toBe(40);
  expect((await Withdrawal.find()).map((w) => w.status)).toEqual(['approved']);
});

test('removing a supporter rejects only their pending contributions', async () => {
  const admin = await addUser('admin');
  const supporter = await addUser('supporter');
  const campaign = await addCampaign();
  await addContribution(campaign, 'pending', 10);
  await addContribution(campaign, 'approved', 20);
  await addContribution(campaign, 'pending', 30, 'other');
  expect((await call('delete', `/users/${supporter.id}`, admin)).status).toBe(200);
  expect(await statuses()).toEqual(['rejected', 'approved', 'pending']);
});

test('if Firebase fails nothing is removed, and trying again works', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const admin = await addUser('admin');
  const creator = await addUser('creator');
  await addUser('supporter');
  await addContribution(await addCampaign(), 'pending', 10);
  deleteUser.mockRejectedValueOnce(Object.assign(new Error('down'), { code: 'auth/internal-error' }));

  expect((await call('delete', `/users/${creator.id}`, admin)).status).toBe(500);
  expect(await User.countDocuments()).toBe(3);
  expect(await Campaign.countDocuments()).toBe(1);
  expect(await statuses()).toEqual(['pending']);
  log.mockRestore();

  expect((await call('delete', `/users/${creator.id}`, admin)).status).toBe(200);
  expect(await statuses()).toEqual(['refunded']);
});

test('a user already missing from Firebase can still be removed', async () => {
  const admin = await addUser('admin');
  const user = await addUser('supporter');
  deleteUser.mockRejectedValueOnce(Object.assign(new Error('gone'), { code: 'auth/user-not-found' }));
  expect((await call('delete', `/users/${user.id}`, admin)).status).toBe(200);
  expect(await User.findById(user.id)).toBeNull();
});
