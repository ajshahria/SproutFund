import { afterEach, expect, test, vi } from 'vitest';
import { stripe } from '../src/config/stripe';
import { addUser, call, useDatabase } from './helpers';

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
