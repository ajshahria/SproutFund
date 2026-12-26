import { afterEach, expect, test, vi } from 'vitest';
import { Campaign } from '../src/models/Campaign';
import { Notification } from '../src/models/Notification';
import { User } from '../src/models/User';
import { Withdrawal } from '../src/models/Withdrawal';
import * as email from '../src/services/email.service';
import { addCampaign, addUser, call, useDatabase } from './helpers';

useDatabase();
afterEach(() => vi.restoreAllMocks());

/** A creator with 500 raised credits who asked to withdraw 200 of them. */
async function setUp() {
  const admin = await addUser('admin');
  await addUser('creator', 'creator', { credits: 20, raised_credits: 500, reserved_credits: 200 });
  const withdrawal = await Withdrawal.create({
    creator_email: 'creator@example.com', creator_name: 'creator', withdrawal_credit: 200, withdrawal_amount: 10,
    payment_system: 'Bkash', account_number: '01700000000',
  });
  return { admin, withdrawal, path: `/withdrawals/${withdrawal.id}/approve` };
}

const balance = async () => {
  const { credits, raised_credits, reserved_credits } = await User.findOne({ role: 'creator' }).orFail();
  return { credits, raised_credits, reserved_credits };
};
const PAID = { credits: 20, raised_credits: 300, reserved_credits: 0 };

test('approving deducts the credits, then notifies and emails the creator', async () => {
  const sendEmail = vi.spyOn(email, 'sendEmail');
  const { admin, path } = await setUp();
  await addCampaign({ amount_raised: 500 });
  const res = await call('patch', path, admin);

  expect(res.status).toBe(200);
  expect(res.body.data.status).toBe('approved');
  expect(await balance()).toEqual(PAID);
  expect((await Campaign.findOne().orFail()).amount_raised).toBe(500); // the public total stays
  const notifications = await Notification.find();
  expect(notifications).toHaveLength(1);
  expect(notifications[0]).toMatchObject({ toEmail: 'creator@example.com', actionRoute: '/dashboard/payment-history' });
  expect(notifications[0].message).toContain('$10');
  expect(sendEmail).toHaveBeenCalledTimes(1);
  expect(sendEmail.mock.calls[0][0].to).toBe('creator@example.com');
});

test('approving twice, at once and again later, deducts once', async () => {
  const { admin, path } = await setUp();
  const results = await Promise.all([call('patch', path, admin), call('patch', path, admin)]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  const again = await call('patch', path, admin);
  expect([again.status, again.body.code]).toEqual([409, 'ALREADY_APPROVED']);
  expect(await balance()).toEqual(PAID);
  expect(await Notification.countDocuments()).toBe(1);
});

test('nothing is marked as paid if the creator no longer holds the credits', async () => {
  const sendEmail = vi.spyOn(email, 'sendEmail');
  const { admin, path } = await setUp();
  await User.updateOne({ role: 'creator' }, { reserved_credits: 0 });
  const res = await call('patch', path, admin);
  expect([res.status, res.body.code]).toEqual([409, 'INSUFFICIENT_CREDITS']);
  expect((await Withdrawal.findOne().orFail()).status).toBe('pending');
  expect((await balance()).raised_credits).toBe(500);
  expect(await Notification.countDocuments()).toBe(0);
  expect(sendEmail).not.toHaveBeenCalled();
});

test('a missing withdrawal is 404 and a bad id is 400', async () => {
  const admin = await addUser('admin');
  expect((await call('patch', '/withdrawals/64b000000000000000000001/approve', admin)).status).toBe(404);
  expect((await call('patch', '/withdrawals/nope/approve', admin)).status).toBe(400);
});
