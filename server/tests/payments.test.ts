import Stripe from 'stripe';
import { afterEach, expect, test, vi } from 'vitest';
import { stripe } from '../src/config/stripe';
import { Payment } from '../src/models/Payment';
import { User } from '../src/models/User';
import { addUser, call, inDays, useDatabase } from './helpers';

useDatabase();
afterEach(() => vi.restoreAllMocks());

const mockCreate = () =>
  vi.spyOn(stripe.checkout.sessions, 'create').mockResolvedValue({ url: 'https://checkout.stripe.com/c/pay/1' } as never);

test.each([
  ['credits_100', 100, 1000],
  ['credits_300', 300, 2500],
  ['credits_800', 800, 6000],
  ['credits_1500', 1500, 11000],
])('checkout for %s asks Stripe for the server price', async (packageId, credits, cents) => {
  const create = mockCreate();
  const supporter = await addUser('supporter');
  const res = await call('post', '/payments/checkout', supporter, { packageId, amount_usd: 1, credits: 99999, user_id: 'fake' });

  expect(res.status).toBe(200);
  expect(res.body).toEqual({ data: { url: 'https://checkout.stripe.com/c/pay/1' } });
  expect(create).toHaveBeenCalledTimes(1);
  expect(create.mock.calls[0][0]).toMatchObject({
    mode: 'payment',
    allowed_payment_method_types: ['card'],
    wallet_options: { link: { display: 'never' } },
    adaptive_pricing: { enabled: false },
    line_items: [{ quantity: 1, price_data: { currency: 'usd', unit_amount: cents, product_data: { name: `${credits} SproutFund credits` } } }],
    metadata: { user_id: supporter.id, package_id: packageId },
    success_url: 'http://localhost:3000/dashboard/purchase-credit/success?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: 'http://localhost:3000/dashboard/purchase-credit',
  });
});

test.each([[{ packageId: 'credits_1' }], [{}]])('checkout rejects %j without calling Stripe', async (body) => {
  const create = mockCreate();
  expect((await call('post', '/payments/checkout', await addUser('supporter'), body)).status).toBe(400);
  expect(create).not.toHaveBeenCalled();
});

test('a suspended supporter cannot start a purchase', async () => {
  const create = mockCreate();
  const supporter = await addUser('supporter', 'supporter', { status: 'suspended' });
  const res = await call('post', '/payments/checkout', supporter, { packageId: 'credits_100' });
  expect([res.status, res.body.code]).toEqual([403, 'ACCOUNT_SUSPENDED']);
  expect(create).not.toHaveBeenCalled();
});

const SESSION = { sessionId: 'cs_test_abc123' };

const mockSession = (userId: string, extra: object = {}) =>
  vi.spyOn(stripe.checkout.sessions, 'retrieve').mockResolvedValue({
    id: SESSION.sessionId, payment_status: 'paid', metadata: { user_id: userId, package_id: 'credits_300' }, ...extra,
  } as never);

const creditsOf = async (user: { id: string }) => (await User.findById(user.id).orFail()).credits;

test('confirming a paid session saves the payment and adds the credits', async () => {
  const supporter = await addUser('supporter', 'supporter', { credits: 50 });
  const retrieve = mockSession(supporter.id);
  const res = await call('post', '/payments/confirm', supporter, { ...SESSION, credits: 99999 });
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ data: { credits: 350 } });
  expect(retrieve.mock.calls[0][0]).toBe('cs_test_abc123');
  expect(await creditsOf(supporter)).toBe(350);
  const payments = await Payment.find();
  expect(payments).toHaveLength(1);
  expect(payments[0]).toMatchObject({
    user_email: 'supporter@example.com', user_name: 'supporter', credits: 300, amount_usd: 25, stripe_session_id: 'cs_test_abc123',
  });
});

test('confirming the same session at once and again later adds the credits once', async () => {
  const supporter = await addUser('supporter', 'supporter', { credits: 50 });
  mockSession(supporter.id);
  const confirm = () => call('post', '/payments/confirm', supporter, SESSION);
  const results = [...(await Promise.all([confirm(), confirm(), confirm()])), await confirm()];
  expect(results.map((r) => [r.status, r.body.data?.credits])).toEqual(Array(4).fill([200, 350]));
  expect(await creditsOf(supporter)).toBe(350);
  expect(await Payment.countDocuments()).toBe(1);
});

test('a session that is not paid adds nothing', async () => {
  const supporter = await addUser('supporter', 'supporter', { credits: 50 });
  mockSession(supporter.id, { payment_status: 'unpaid' });
  const res = await call('post', '/payments/confirm', supporter, SESSION);
  expect([res.status, res.body.code]).toEqual([409, 'NOT_PAID']);
  expect(await creditsOf(supporter)).toBe(50);
  expect(await Payment.countDocuments()).toBe(0);
});

test("someone else's session adds nothing to either account", async () => {
  const buyer = await addUser('supporter', 'buyer');
  const other = await addUser('supporter', 'other');
  mockSession(buyer.id);
  const res = await call('post', '/payments/confirm', other, SESSION);
  expect([res.status, res.body.code]).toEqual([403, 'FORBIDDEN']);
  expect([await creditsOf(buyer), await creditsOf(other)]).toEqual([0, 0]);
  expect(await Payment.countDocuments()).toBe(0);
});

test('a session Stripe does not know is 404, and a malformed id is 400', async () => {
  const supporter = await addUser('supporter');
  const retrieve = vi.spyOn(stripe.checkout.sessions, 'retrieve').mockRejectedValue(
    new Stripe.errors.StripeInvalidRequestError({ type: 'invalid_request_error', code: 'resource_missing', message: 'No such session' }),
  );
  expect((await call('post', '/payments/confirm', supporter, SESSION)).status).toBe(404);
  retrieve.mockClear();
  for (const body of [{}, { sessionId: '../customers' }]) {
    expect((await call('post', '/payments/confirm', supporter, body)).status).toBe(400);
  }
  expect(retrieve).not.toHaveBeenCalled();
});

test('a supporter suspended after paying still gets the credits', async () => {
  const supporter = await addUser('supporter', 'supporter', { status: 'suspended' });
  mockSession(supporter.id);
  expect((await call('post', '/payments/confirm', supporter, SESSION)).body.data).toEqual({ credits: 300 });
});

test('/payments/mine shows only my purchases, newest first', async () => {
  const supporter = await addUser('supporter');
  const add = (stripe_session_id: string, days: number, user_email = 'supporter@example.com') =>
    Payment.create({ user_email, user_name: 'x', credits: 100, amount_usd: 10, stripe_session_id, payment_date: inDays(days) });
  await add('cs_old', -2);
  await add('cs_new', -1);
  await add('cs_other', -1, 'other@example.com');
  const res = await call('get', '/payments/mine', supporter);
  expect(res.body.data.map((p: { stripe_session_id: string }) => p.stripe_session_id)).toEqual(['cs_new', 'cs_old']);
});
