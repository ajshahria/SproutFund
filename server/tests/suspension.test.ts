import { expect, test } from 'vitest';
import { Campaign } from '../src/models/Campaign';
import { Contribution } from '../src/models/Contribution';
import { User } from '../src/models/User';
import { Withdrawal } from '../src/models/Withdrawal';
import { addCampaign, addUser, call, useDatabase } from './helpers';

useDatabase();

/** A creator with 200 raised credits, and a supporter whose 40 credits wait for a review. */
async function setUp() {
  const admin = await addUser('admin');
  const creator = await addUser('creator', 'creator', { raised_credits: 200 });
  const supporter = await addUser('supporter', 'supporter', { credits: 100 });
  const campaign = await addCampaign({ amount_raised: 200 });
  const contribute = () => call('post', '/contributions', supporter, { campaign_id: campaign.id, contribution_amount: 40 });
  const waiting = (await contribute()).body.data._id;

  return {
    contribute,
    approve: () => call('patch', `/contributions/${waiting}/approve`, creator),
    reject: () => call('patch', `/contributions/${waiting}/reject`, creator),
    edit: () => call('patch', `/campaigns/${campaign.id}`, creator, { campaign_title: 'New title' }),
    withdraw: () => call('post', '/withdrawals', creator, { withdrawal_credit: 200, payment_system: 'Bkash', account_number: '01700000000' }),
    payOut: (id: string) => call('patch', `/withdrawals/${id}/approve`, admin),
    setCreator: (status: string) => call('patch', `/users/${creator.id}/status`, admin, { status }),
    setCampaign: (status: string) => call('patch', `/campaigns/${campaign.id}/status`, admin, { status }),
  };
}

const answer = (res: { status: number; body: { code?: string } }) => [res.status, res.body.code];

const state = async () => {
  const creator = await User.findOne({ role: 'creator' }).orFail();
  return {
    supporter: (await User.findOne({ role: 'supporter' }).orFail()).credits,
    raised: creator.raised_credits,
    reserved: creator.reserved_credits,
    campaignRaised: (await Campaign.findOne().orFail()).amount_raised,
    title: (await Campaign.findOne().orFail()).campaign_title,
    contributions: (await Contribution.find()).map((c) => c.status),
  };
};

const FROZEN = { supporter: 60, raised: 200, reserved: 0, campaignRaised: 200, title: 'Solar Lamps', contributions: ['pending'] };

test('while a creator is suspended, their campaigns take no credits, approvals or edits', async () => {
  const { contribute, approve, edit, withdraw, setCreator } = await setUp();
  await setCreator('suspended');
  expect(answer(await contribute())).toEqual([409, 'CREATOR_SUSPENDED']);
  expect(answer(await approve())).toEqual([403, 'ACCOUNT_SUSPENDED']);
  expect(answer(await edit())).toEqual([403, 'ACCOUNT_SUSPENDED']);
  expect(answer(await withdraw())).toEqual([403, 'ACCOUNT_SUSPENDED']);
  expect(await state()).toEqual(FROZEN);
});

test('while a campaign is suspended, it takes no credits, approvals or edits', async () => {
  const { contribute, approve, edit, setCampaign } = await setUp();
  await setCampaign('suspended');
  expect(answer(await contribute())).toEqual([404, 'NOT_FOUND']);
  expect(answer(await approve())).toEqual([409, 'CAMPAIGN_SUSPENDED']);
  expect(answer(await edit())).toEqual([409, 'CAMPAIGN_SUSPENDED']);
  expect(await state()).toEqual(FROZEN);
});

test('a suspended creator can still reject, which refunds the supporter', async () => {
  const { reject, setCreator, setCampaign } = await setUp();
  await setCampaign('suspended');
  await setCreator('suspended');
  expect((await reject()).status).toBe(200);
  expect(await state()).toEqual({ ...FROZEN, supporter: 100, contributions: ['rejected'] });
});

test('credits approved before a campaign was suspended can still be withdrawn', async () => {
  const { withdraw, payOut, setCampaign } = await setUp();
  await setCampaign('suspended');
  const request = await withdraw();
  expect(request.status).toBe(201);
  expect((await payOut(request.body.data._id)).status).toBe(200);
  expect((await state()).raised).toBe(0);
});

test('a suspended creator is not paid until they are active again', async () => {
  const { withdraw, payOut, setCreator } = await setUp();
  const id = (await withdraw()).body.data._id;
  await setCreator('suspended');
  expect(answer(await payOut(id))).toEqual([409, 'CREATOR_SUSPENDED']);
  expect(await state()).toEqual({ ...FROZEN, reserved: 200 });
  expect((await Withdrawal.findOne().orFail()).status).toBe('pending');

  await setCreator('active');
  expect((await payOut(id)).status).toBe(200);
  expect(await state()).toEqual({ ...FROZEN, raised: 0 });
});

test('everything works again once the creator and campaign are active', async () => {
  const { contribute, approve, edit, setCreator, setCampaign } = await setUp();
  await setCampaign('suspended');
  await setCreator('suspended');
  await setCampaign('approved');
  await setCreator('active');
  expect((await contribute()).status).toBe(201);
  expect((await approve()).status).toBe(200);
  expect((await edit()).status).toBe(200);
  expect(await state()).toEqual({
    supporter: 20, raised: 240, reserved: 0, campaignRaised: 240, title: 'New title', contributions: ['approved', 'pending'],
  });
});

test.each([
  ['the creator', 'setCreator'],
  ['the campaign', 'setCampaign'],
] as const)('approving at the same moment as suspending %s moves all of the credits or none', async (_name, suspend) => {
  const actions = await setUp();
  const [approval, suspension] = await Promise.all([actions.approve(), actions[suspend]('suspended')]);
  expect(suspension.status).toBe(200);
  const approved = { ...FROZEN, raised: 240, campaignRaised: 240, contributions: ['approved'] };
  expect(await state()).toEqual(approval.status === 200 ? approved : FROZEN);
});
