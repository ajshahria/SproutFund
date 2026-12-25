import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { CREDITS_PER_USD, MIN_WITHDRAWAL_CREDITS, SIGNUP_CREDITS, WITHDRAWAL_STEP } from '../src/constants/credits';
import { PACKAGES } from '../src/constants/packages';
import { Campaign } from '../src/models/Campaign';
import { Contribution } from '../src/models/Contribution';
import { Notification } from '../src/models/Notification';
import { Payment } from '../src/models/Payment';
import { Report } from '../src/models/Report';
import { SignupGrant } from '../src/models/SignupGrant';
import { User } from '../src/models/User';
import { Withdrawal } from '../src/models/Withdrawal';
import { sendEmail } from '../src/services/email.service';
import { notify } from '../src/services/notification.service';

let mongo: MongoMemoryReplSet;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create();
  await mongoose.connect(mongo.getUri('test'));
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
});

beforeEach(() => Notification.deleteMany({}));

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('the 8 PRD collections exist under their PRD names', () => {
  const names = [User, SignupGrant, Campaign, Contribution, Payment, Withdrawal, Notification, Report]
    .map((model) => model.collection.name);
  expect(names).toEqual([
    'users', 'signup_grants', 'campaigns', 'contributions', 'payments', 'withdrawals', 'notifications', 'reports',
  ]);
});

test('the database allows one report per person per campaign', async () => {
  const report = {
    campaign_id: new mongoose.Types.ObjectId(), campaign_title: 'Solar Lamps', creator_email: 'c@example.com',
    reporter_name: 'Rina', reporter_email: 'R@Example.com', reason: 'Misleading images',
  };
  await Report.create(report);
  await expect(Report.create({ ...report, reporter_email: 'r@example.com' })).rejects.toMatchObject({ code: 11000 });
});

test('notify saves an unread notification', async () => {
  await notify({ message: 'Hello', toEmail: 'Rina@Example.com', actionRoute: '/dashboard' });
  expect(await Notification.findOne().lean()).toMatchObject({
    message: 'Hello', toEmail: 'rina@example.com', actionRoute: '/dashboard', is_read: false,
  });
});

test('notify rolls back with the transaction it belongs to', async () => {
  await expect(mongoose.connection.transaction(async (session) => {
    await notify({ message: 'Hello', toEmail: 'rina@example.com', actionRoute: '/dashboard' }, session);
    throw new Error('abort');
  })).rejects.toThrow('abort');
  expect(await Notification.countDocuments()).toBe(0);
});

test('sendEmail only logs for now', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  await sendEmail({ to: 'rina@example.com', subject: 'Approved', html: '<p>Hi</p>' });
  expect(log).toHaveBeenCalledWith(expect.stringContaining('Approved'));
  log.mockRestore();
});

test('credit constants match the PRD', () => {
  expect(SIGNUP_CREDITS).toEqual({ supporter: 50, creator: 20 });
  expect(CREDITS_PER_USD).toBe(20);
  expect(MIN_WITHDRAWAL_CREDITS).toBe(200);
  expect(WITHDRAWAL_STEP).toBe(20);
  expect(PACKAGES.map((p) => [p.credits, p.amount_usd])).toEqual([[100, 10], [300, 25], [800, 60], [1500, 110]]);
});
