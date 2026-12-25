import { afterEach, expect, test, vi } from 'vitest';
import { Campaign } from '../src/models/Campaign';
import { Contribution } from '../src/models/Contribution';
import { Notification } from '../src/models/Notification';
import { User } from '../src/models/User';
import * as email from '../src/services/email.service';
import { addCampaign, addUser, call, inDays, useDatabase } from './helpers';

useDatabase();
afterEach(() => vi.restoreAllMocks());

/** A supporter with 60 credits left after contributing 40 to the creator's campaign. */
async function setUp(campaignExtra: object = {}) {
  const creator = await addUser('creator');
  await addUser('supporter', 'supporter', { credits: 60 });
  const campaign = await addCampaign(campaignExtra);
  const contribution = await Contribution.create({
    campaign_id: campaign.id, campaign_title: campaign.campaign_title, contribution_amount: 40,
    supporter_email: 'supporter@example.com', supporter_name: 'supporter',
    creator_name: 'creator', creator_email: 'creator@example.com',
  });
  return { creator, contribution, path: `/contributions/${contribution.id}` };
}

const state = async () => ({
  status: (await Contribution.findOne().orFail()).status,
  credits: (await User.findOne({ role: 'supporter' }).orFail()).credits,
  raised: (await User.findOne({ user_email: 'creator@example.com' }).orFail()).raised_credits,
  campaignRaised: (await Campaign.findOne().orFail()).amount_raised,
});

const APPROVED = { status: 'approved', credits: 60, raised: 40, campaignRaised: 40 };
const REJECTED = { status: 'rejected', credits: 100, raised: 0, campaignRaised: 0 };
const PENDING = { status: 'pending', credits: 60, raised: 0, campaignRaised: 0 };

test.each([
  ['approve', APPROVED],
  ['reject', REJECTED],
] as const)('%s moves the credits, then notifies and emails the supporter', async (action, expected) => {
  const sendEmail = vi.spyOn(email, 'sendEmail');
  const { creator, path } = await setUp({ campaign_title: 'Lamps <b>& Light</b>' });
  const res = await call('patch', `${path}/${action}`, creator);

  expect(res.status).toBe(200);
  expect(res.body.data.status).toBe(expected.status);
  expect(await state()).toEqual(expected);
  const notifications = await Notification.find();
  expect(notifications).toHaveLength(1);
  expect(notifications[0]).toMatchObject({ toEmail: 'supporter@example.com', actionRoute: '/dashboard/my-contributions' });
  expect(notifications[0].message).toContain(expected.status);
  expect(sendEmail).toHaveBeenCalledTimes(1);
  expect(sendEmail.mock.calls[0][0].to).toBe('supporter@example.com');
  expect(sendEmail.mock.calls[0][0].html).not.toContain('<b>');
});

test.each([
  ['approve', 'approve', [APPROVED]],
  ['reject', 'reject', [REJECTED]],
  ['approve', 'reject', [APPROVED, REJECTED]],
] as const)('%s and %s at the same moment count once', async (first, second, outcomes) => {
  const { creator, path } = await setUp();
  const results = await Promise.all([first, second].map((action) => call('patch', `${path}/${action}`, creator)));
  expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  expect(results.find((r) => r.status === 409)!.body.code).toBe('ALREADY_REVIEWED');
  expect(outcomes).toContainEqual(await state());
  expect(await Notification.countDocuments()).toBe(1);

  expect((await call('patch', `${path}/${first}`, creator)).status).toBe(409);
  expect(outcomes).toContainEqual(await state());
});

test('approvals for one campaign at the same moment are all counted', async () => {
  const { creator, contribution } = await setUp();
  const copy = contribution.toObject() as Record<string, unknown>;
  delete copy._id;
  const others = await Contribution.create([copy, copy]);
  const all = [contribution, ...others];
  const results = await Promise.all(all.map((c) => call('patch', `/contributions/${c.id}/approve`, creator)));
  expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
  expect(await state()).toEqual({ ...APPROVED, raised: 120, campaignRaised: 120 });
});

test.each(['approve', 'reject'])('another creator cannot %s', async (action) => {
  const { path } = await setUp();
  const other = await addUser('creator', 'other');
  const res = await call('patch', `${path}/${action}`, other);
  expect([res.status, res.body.code]).toEqual([403, 'FORBIDDEN']);
  expect(await state()).toEqual(PENDING);
});

test('a missing contribution is 404 and a bad id is 400', async () => {
  const creator = await addUser('creator');
  expect((await call('patch', '/contributions/64b000000000000000000001/approve', creator)).status).toBe(404);
  expect((await call('patch', '/contributions/nope/reject', creator)).status).toBe(400);
});

test('a contribution refunded by a deletion cannot be reviewed', async () => {
  const { creator, contribution, path } = await setUp();
  await contribution.updateOne({ status: 'refunded' });
  expect((await call('patch', `${path}/reject`, creator)).status).toBe(409);
  expect((await state()).credits).toBe(60);
});

test('a contribution can be reviewed after the campaign ends', async () => {
  const { creator, path } = await setUp({ deadline: inDays(-1) });
  expect((await call('patch', `${path}/approve`, creator)).status).toBe(200);
  expect(await state()).toEqual(APPROVED);
});

test('approving while the campaign is deleted never loses credits', async () => {
  const { creator, contribution, path } = await setUp();
  const [reviewed, deleted] = await Promise.all([
    call('patch', `${path}/approve`, creator),
    call('delete', `/campaigns/${contribution.campaign_id}`, creator),
  ]);
  expect([200, 409]).toContain(reviewed.status);
  expect(deleted.status).toBe(200);
  expect((await Contribution.findOne().orFail()).status).toBe('refunded');
  expect((await User.findOne({ role: 'supporter' }).orFail()).credits).toBe(100);
  expect((await User.findOne({ role: 'creator' }).orFail()).raised_credits).toBe(0);
});
