import { expect, test } from 'vitest';
import { Campaign } from '../src/models/Campaign';
import { Contribution } from '../src/models/Contribution';
import { User } from '../src/models/User';
import { Withdrawal } from '../src/models/Withdrawal';
import { addCampaign, addUser, call, useDatabase } from './helpers';

useDatabase();

type Account = { id: string };

const contribute = (supporter: Account, campaign: Account, contribution_amount: number) =>
  call('post', '/contributions', supporter, { campaign_id: campaign.id, contribution_amount });

const review = (creator: Account, contributionId: string, action: 'approve' | 'reject') =>
  call('patch', `/contributions/${contributionId}/${action}`, creator);

const withdraw = (creator: Account, withdrawal_credit: number) =>
  call('post', '/withdrawals', creator, { withdrawal_credit, payment_system: 'Bkash', account_number: '01700000000' });

const payOut = (admin: Account, withdrawalId: string) => call('patch', `/withdrawals/${withdrawalId}/approve`, admin);

const remove = (user: Account, campaign: Account) => call('delete', `/campaigns/${campaign.id}`, user);

const sum = (amounts: number[]) => amounts.reduce((total, amount) => total + amount, 0);

test('credits stay correct from the first contribution to a deletion after the payout', async () => {
  const admin = await addUser('admin');
  const creator = await addUser('creator');
  const ana = await addUser('supporter', 'ana', { credits: 300 });
  const ben = await addUser('supporter', 'ben', { credits: 100 });
  const campaign = await addCampaign();

  const balances = async () => {
    const [a, b, c] = await Promise.all([ana, ben, creator].map((user) => User.findById(user.id).orFail()));
    return { ana: a.credits, ben: b.credits, raised: c.raised_credits, reserved: c.reserved_credits };
  };

  const first = await contribute(ana, campaign, 150);
  const second = await contribute(ben, campaign, 100);
  expect((await contribute(ana, campaign, 50)).status).toBe(201); // stays pending
  expect(await balances()).toEqual({ ana: 100, ben: 0, raised: 0, reserved: 0 });

  expect((await review(creator, first.body.data._id, 'approve')).status).toBe(200);
  expect((await review(creator, second.body.data._id, 'approve')).status).toBe(200);
  expect(await balances()).toEqual({ ana: 100, ben: 0, raised: 250, reserved: 0 });

  const withdrawal = await withdraw(creator, 240);
  expect(withdrawal.status).toBe(201);
  expect(await balances()).toEqual({ ana: 100, ben: 0, raised: 250, reserved: 240 });

  expect((await payOut(admin, withdrawal.body.data._id)).status).toBe(200);
  const paidOut = { ana: 100, ben: 0, raised: 10, reserved: 0 };
  expect(await balances()).toEqual(paidOut);
  expect((await Campaign.findById(campaign.id).orFail()).amount_raised).toBe(250);

  const refused = await remove(creator, campaign);
  expect([refused.status, refused.body.code]).toEqual([409, 'CREDITS_WITHDRAWN']);
  expect(await balances()).toEqual(paidOut);
  expect(await Campaign.countDocuments()).toBe(1);

  expect((await remove(admin, campaign)).status).toBe(200);
  expect(await balances()).toEqual({ ana: 300, ben: 100, raised: 0, reserved: 0 });
  expect(await Contribution.countDocuments({ status: 'refunded' })).toBe(3);
});

test('no credit is lost or duplicated when everything happens at once', async () => {
  const admin = await addUser('admin');
  const creator = await addUser('creator', 'creator', { raised_credits: 400 });
  const supporters = await Promise.all([
    addUser('supporter', 'ana', { credits: 300 }), // runs short in the first round
    addUser('supporter', 'ben', { credits: 1000 }),
    addUser('supporter', 'cat', { credits: 1000 }),
  ]);

  async function checkTotals() {
    const users = await User.find();
    const pending = await Contribution.find({ status: 'pending' });
    const withdrawals = await Withdrawal.find();
    const owner = users.find((user) => user.role === 'creator')!;
    const creditsIn = (status: string) => sum(withdrawals.filter((w) => w.status === status).map((w) => w.withdrawal_credit));

    expect(
      sum(users.map((user) => user.credits)) + sum(pending.map((c) => c.contribution_amount)) + owner.raised_credits + creditsIn('approved'),
    ).toBe(2700);
    expect(Math.min(...users.map((user) => user.credits))).toBeGreaterThanOrEqual(0);
    expect(owner.reserved_credits).toBe(creditsIn('pending'));
    expect(owner.raised_credits).toBeGreaterThanOrEqual(owner.reserved_credits);
    for (const campaign of await Campaign.find()) {
      const approved = await Contribution.find({ campaign_id: campaign._id, status: 'approved' });
      expect(campaign.amount_raised).toBe(sum(approved.map((c) => c.contribution_amount)));
    }
  }

  for (let round = 0; round < 5; round++) {
    const deleted = await addCampaign();
    const kept = await addCampaign();
    const saved = await Promise.all(
      [deleted, kept, deleted, kept, deleted, kept].map((campaign, i) => contribute(supporters[i % 3], campaign, 100)),
    );
    const ids = saved.filter((res) => res.status === 201).map((res) => res.body.data._id as string);
    const waiting = await Withdrawal.find({ status: 'pending' });

    // Every pair is the same request sent twice, or two that compete for the same credits
    const results = await Promise.all([
      ...ids.slice(0, 2).flatMap((id) => [review(creator, id, 'approve'), review(creator, id, 'approve')]),
      ...ids.slice(2, 3).flatMap((id) => [review(creator, id, 'reject'), review(creator, id, 'reject')]),
      ...ids.slice(3, 4).flatMap((id) => [review(creator, id, 'approve'), review(creator, id, 'reject')]),
      contribute(supporters[0], deleted, 100),
      contribute(supporters[0], kept, 100),
      withdraw(creator, 200),
      withdraw(creator, 200),
      ...waiting.flatMap(({ id }) => [payOut(admin, id), payOut(admin, id)]),
      remove(creator, deleted),
      remove(creator, deleted),
    ]);

    for (const { status } of [...saved, ...results]) expect([200, 201, 404, 409]).toContain(status);
    await checkTotals();
  }
  // The rounds really did pay out and refund
  expect(await Withdrawal.countDocuments({ status: 'approved' })).toBeGreaterThan(0);
  expect(await Contribution.countDocuments({ status: 'refunded' })).toBeGreaterThan(0);
});
