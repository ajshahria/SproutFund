import request from 'supertest';
import { afterEach, expect, test, vi } from 'vitest';
import app from '../src/app';
import { env } from '../src/config/env';
import { stripe } from '../src/config/stripe';
import { Payment } from '../src/models/Payment';
import { User } from '../src/models/User';
import { addUser, call, useDatabase } from './helpers';

const SECRET = 'whsec_test';

useDatabase();
afterEach(() => {
  vi.restoreAllMocks();
  env.STRIPE_WEBHOOK_SECRET = SECRET;
});

const paid = (userId: string, extra: object = {}) => ({
  id: 'cs_test_abc123', object: 'checkout.session', payment_status: 'paid',
  metadata: { user_id: userId, package_id: 'credits_300' }, ...extra,
});

/** Sends an event signed the way Stripe signs it. */
function notify(session: object, { type = 'checkout.session.completed', secret = SECRET, change = (body: string) => body } = {}) {
  const payload = JSON.stringify({ id: 'evt_1', object: 'event', type, data: { object: session } });
  return request(app)
    .post('/api/v1/payments/webhook')
    .set('Content-Type', 'application/json')
    .set('Stripe-Signature', stripe.webhooks.generateTestHeaderString({ payload, secret }))
    .send(change(payload));
}

const creditsOf = async (user: { id: string }) => (await User.findById(user.id).orFail()).credits;

test('a buyer who never comes back from Stripe still gets the credits', async () => {
  const supporter = await addUser('supporter', 'supporter', { credits: 50 });
  expect((await notify(paid(supporter.id))).status).toBe(200);
  expect(await creditsOf(supporter)).toBe(350);
  expect(await Payment.find()).toMatchObject([{
    user_email: 'supporter@example.com', user_name: 'supporter', credits: 300, amount_usd: 25, stripe_session_id: 'cs_test_abc123',
  }]);
});

test.each([
  ['became a creator', { role: 'creator' }],
  ['was suspended', { status: 'suspended' }],
])('a buyer who %s after paying still gets the credits', async (_name, change) => {
  const buyer = await addUser('supporter');
  await User.updateOne({ _id: buyer.id }, change);
  expect((await notify(paid(buyer.id))).status).toBe(200);
  expect(await creditsOf(buyer)).toBe(300);
});

test('repeated messages and the success page together add the credits once', async () => {
  const supporter = await addUser('supporter');
  vi.spyOn(stripe.checkout.sessions, 'retrieve').mockResolvedValue(paid(supporter.id) as never);
  const confirm = () => call('post', '/payments/confirm', supporter, { sessionId: 'cs_test_abc123' });
  const results = [
    ...(await Promise.all([notify(paid(supporter.id)), confirm(), notify(paid(supporter.id)), confirm()])),
    await notify(paid(supporter.id)),
    await confirm(),
  ];
  expect(results.map((r) => r.status)).toEqual(Array(6).fill(200));
  expect(await creditsOf(supporter)).toBe(300);
  expect(await Payment.countDocuments()).toBe(1);
});

test.each([
  ['signed with another secret', { secret: 'whsec_wrong' }],
  ['changed after signing', { change: (body: string) => body.replace('credits_300', 'credits_1500') }],
])('a message %s is refused', async (_name, options) => {
  const supporter = await addUser('supporter');
  const res = await notify(paid(supporter.id), options);
  expect([res.status, res.body.code]).toEqual([400, 'INVALID_SIGNATURE']);
  expect(await creditsOf(supporter)).toBe(0);
});

test('a message without a signature or body is refused', async () => {
  const res = await request(app).post('/api/v1/payments/webhook');
  expect([res.status, res.body.code]).toEqual([400, 'INVALID_SIGNATURE']);
});

test.each([
  ['an unpaid session', { payment_status: 'unpaid' }, {}],
  ['another kind of event', {}, { type: 'checkout.session.expired' }],
  ['a payment not made through SproutFund', { metadata: {} }, {}],
])('%s adds nothing', async (_name, extra, options) => {
  const supporter = await addUser('supporter');
  expect((await notify(paid(supporter.id, extra), options)).status).toBe(200);
  expect(await creditsOf(supporter)).toBe(0);
  expect(await Payment.countDocuments()).toBe(0);
});

test('a payment from a removed user is logged, and Stripe is not asked to retry', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const supporter = await addUser('supporter');
  await User.deleteOne({ _id: supporter.id });
  expect((await notify(paid(supporter.id))).status).toBe(200);
  expect(log.mock.calls.flat().join(' ')).toContain('cs_test_abc123');
  expect(await Payment.countDocuments()).toBe(0);
});

test('without the webhook secret, Stripe is told to retry later', async () => {
  env.STRIPE_WEBHOOK_SECRET = '';
  const supporter = await addUser('supporter');
  const res = await notify(paid(supporter.id));
  expect([res.status, res.body.code]).toEqual([503, 'WEBHOOK_NOT_SET_UP']);
  expect(await creditsOf(supporter)).toBe(0);
});

test('Stripe is not held back by the limit on payment requests', async () => {
  const supporter = await addUser('supporter');
  for (let i = 0; i < 31; i++) await call('post', '/payments/checkout', supporter, {});
  expect((await call('post', '/payments/checkout', supporter, {})).status).toBe(429);
  expect((await notify(paid(supporter.id))).status).toBe(200);
});
