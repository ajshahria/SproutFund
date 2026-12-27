import { beforeEach, expect, test, vi } from 'vitest';
import { Campaign } from '../src/models/Campaign';
import { Contribution } from '../src/models/Contribution';
import { SignupGrant } from '../src/models/SignupGrant';
import { User } from '../src/models/User';
import { Withdrawal } from '../src/models/Withdrawal';
import { createCampaign } from '../src/services/campaign.service';
import { changeUserRole, removeUser } from '../src/services/user.service';
import { addCampaign, addUser, call, inDays, useDatabase } from './helpers';

const deleteUser = vi.hoisted(() => vi.fn());

// Stands in for Google's servers: the "token" is the JSON of its own claims.
// Like Firebase, it accepts the token of a deleted account unless asked to check.
vi.mock('../src/config/firebase', () => ({
  firebaseAuth: () => ({
    deleteUser,
    verifyIdToken: async (token: string, checkRevoked?: boolean) => {
      const claims = JSON.parse(token);
      if (checkRevoked && deleteUser.mock.calls.some(([uid]) => uid === claims.uid)) {
        throw Object.assign(new Error('gone'), { code: 'auth/user-not-found' });
      }
      return claims;
    },
  }),
}));

useDatabase();
beforeEach(() => deleteUser.mockReset().mockResolvedValue(undefined));

const signUp = (email: string, uid: string) =>
  call('post', '/auth/session', null, { idToken: JSON.stringify({ uid, email, email_verified: true, name: 'Rina Das' }), role: 'supporter' });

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

test('a removed user cannot come back with an old Firebase login', async () => {
  const admin = await addUser('admin');
  const user = { id: (await signUp('rina@example.com', 'uid-1')).body.data.user._id };
  expect((await call('delete', `/users/${user.id}`, admin)).status).toBe(200);
  const back = await signUp('rina@example.com', 'uid-1');
  expect([back.status, back.body.code]).toEqual([401, 'INVALID_TOKEN']);
  expect(await User.countDocuments({ user_email: 'rina@example.com' })).toBe(0);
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

const demote = (user: { id: string }, admin: { id: string }) =>
  call('patch', `/users/${user.id}/role`, admin, { role: 'supporter' });
const remove = (user: { id: string }, admin: { id: string }) => call('delete', `/users/${user.id}`, admin);

test.each([
  ['demote each other', demote, demote],
  ['remove each other', remove, remove],
  ['demote and remove each other', demote, remove],
])('when two admins %s at the same moment, one stays an admin', async (_name, first, second) => {
  for (let i = 0; i < 5; i++) {
    await User.deleteMany({});
    deleteUser.mockClear();
    const [a, b] = [await addUser('admin', 'a'), await addUser('admin', 'b')];
    const results = await Promise.all([first(b, a), second(a, b)]);
    expect(await User.countDocuments({ role: 'admin' })).toBe(1);
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    // Nobody loses their login unless they were really removed
    expect(deleteUser).toHaveBeenCalledTimes(2 - (await User.countDocuments()));
  }
});

test('when three admins demote each other in a circle, one stays an admin', async () => {
  for (let i = 0; i < 5; i++) {
    await User.deleteMany({});
    const [a, b, c] = [await addUser('admin', 'a'), await addUser('admin', 'b'), await addUser('admin', 'c')];
    await Promise.all([demote(b, a), demote(c, b), demote(a, c)]);
    expect(await User.countDocuments({ role: 'admin' })).toBeGreaterThan(0);
  }
});

test('someone who just stopped being an admin cannot change or remove users', async () => {
  const admin = await addUser('admin');
  const user = await addUser('supporter');
  await User.updateOne({ _id: admin.id }, { role: 'supporter' });
  await expect(changeUserRole(user.id, 'creator', admin)).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
  await expect(removeUser(user.id, admin)).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
  expect((await User.findById(user.id).orFail()).role).toBe('supporter');
  expect(deleteUser).not.toHaveBeenCalled();
});

const NEW_CAMPAIGN = {
  campaign_title: 'Solar Lamps', campaign_story: 'Light for forty homes in the hills.', category: 'Technology',
  funding_goal: 1000, minimum_contribution: 10, deadline: inDays(30), reward_info: 'A photo update',
  campaign_image_url: 'https://example.com/solar.jpg',
};

// Each change happens after the creator's request passed the login and role checks
test.each([
  ['removed', (id: string) => User.deleteOne({ _id: id }), 'FORBIDDEN'],
  ['made a supporter', (id: string) => User.updateOne({ _id: id }, { role: 'supporter' }), 'FORBIDDEN'],
  ['suspended', (id: string) => User.updateOne({ _id: id }, { status: 'suspended' }), 'ACCOUNT_SUSPENDED'],
])('a creator who was just %s cannot add a campaign', async (_name, change, code) => {
  const creator = await addUser('creator');
  await change(creator.id);
  await expect(createCampaign(NEW_CAMPAIGN as never, creator)).rejects.toMatchObject({ status: 403, code });
  expect(await Campaign.countDocuments()).toBe(0);
});

test.each([
  ['role change', 'patch', '/role', { role: 'supporter' }, 409, 1],
  ['removal', 'delete', '', undefined, 200, 0],
] as const)('a %s while a campaign is being saved leaves no campaign without its creator', async (_name, method, path, body, status, campaigns) => {
  const admin = await addUser('admin');
  const creator = await addUser('creator');
  const create = Campaign.create.bind(Campaign) as (...args: unknown[]) => Promise<unknown>;
  let change: Promise<{ status: number }> | undefined;
  vi.spyOn(Campaign, 'create').mockImplementationOnce((async (...args: unknown[]) => {
    change = Promise.resolve(call(method, `/users/${creator.id}${path}`, admin, body));
    await new Promise((resolve) => setTimeout(resolve, 300)); // time for the admin's change to land first
    return create(...args);
  }) as never);

  expect((await call('post', '/campaigns', creator, NEW_CAMPAIGN)).status).toBe(201);
  expect((await change!).status).toBe(status);
  expect(await Campaign.countDocuments()).toBe(campaigns);
  expect(await User.countDocuments({ role: 'creator' })).toBe(campaigns);
});
