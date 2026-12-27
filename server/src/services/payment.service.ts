import mongoose from 'mongoose';
import Stripe from 'stripe';
import { env } from '../config/env';
import { stripe } from '../config/stripe';
import { PACKAGES } from '../constants/packages';
import { Payment } from '../models/Payment';
import { User } from '../models/User';
import { AppError } from '../utils/AppError';
import type { PackageId } from '../validators/payment.validator';

interface Buyer {
  id: string;
  user_email: string;
  display_name: string;
  status: 'active' | 'suspended';
}

/** Returns the Stripe page where the buyer pays. */
export async function createCheckout(packageId: PackageId, buyer: Buyer) {
  if (buyer.status === 'suspended') {
    throw new AppError(403, 'Your account is suspended, so you cannot buy credits', 'ACCOUNT_SUSPENDED');
  }
  const { credits, amount_usd } = PACKAGES.find((p) => p.id === packageId)!;
  const page = `${env.CLIENT_URL}/dashboard/purchase-credit`;

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    // Cards are paid at once, so the success page can confirm straight away
    allowed_payment_method_types: ['card'],
    // Link would add bank and Klarna payments
    wallet_options: { link: { display: 'never' } },
    // Everyone pays the USD price, not a converted one
    adaptive_pricing: { enabled: false },
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'usd',
        unit_amount: amount_usd * 100,
        product_data: { name: `${credits} SproutFund credits` },
      },
    }],
    metadata: { user_id: buyer.id, package_id: packageId },
    success_url: `${page}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: page,
  });
  return { url: session.url };
}

async function getSession(sessionId: string) {
  try {
    return await stripe.checkout.sessions.retrieve(sessionId);
  } catch (err) {
    if (err instanceof Stripe.errors.StripeInvalidRequestError && err.code === 'resource_missing') {
      throw new AppError(404, 'Payment session not found', 'NOT_FOUND');
    }
    throw err;
  }
}

/** Adds the credits of a paid session once, and returns the buyer's balance. Safe to call again. */
export async function confirmPayment(sessionId: string, buyer: Buyer) {
  const session = await getSession(sessionId);
  if (session.metadata?.user_id !== buyer.id) {
    throw new AppError(403, 'This payment belongs to someone else', 'FORBIDDEN');
  }
  if (session.payment_status !== 'paid') throw new AppError(409, 'This payment is not complete', 'NOT_PAID');
  return addCredits(session, buyer);
}

/** Saves the payment and adds its credits, unless that was already done. Returns the buyer's balance. */
async function addCredits(session: Stripe.Checkout.Session, buyer: Pick<Buyer, 'id' | 'user_email' | 'display_name'>) {
  const { credits, amount_usd } = PACKAGES.find((p) => p.id === session.metadata!.package_id)!;

  try {
    return await mongoose.connection.transaction(async (dbSession) => {
      // The unique stripe_session_id fails here if this payment was already saved
      await Payment.create(
        [{ user_email: buyer.user_email, user_name: buyer.display_name, credits, amount_usd, stripe_session_id: session.id }],
        { session: dbSession },
      );
      const user = await User.findByIdAndUpdate(
        buyer.id,
        { $inc: { credits } },
        { returnDocument: 'after', session: dbSession },
      ).orFail();
      return { credits: user.credits };
    });
  } catch (err) {
    if ((err as { code?: unknown }).code !== 11000) throw err;
    const user = await User.findById(buyer.id).orFail();
    return { credits: user.credits };
  }
}

/**
 * Handles a message from Stripe, so a buyer gets the credits even if they never come back to our site.
 * Stripe repeats the message until it gets a 2xx answer.
 */
export async function handleStripeEvent(body: Buffer, signature = '') {
  if (!env.STRIPE_WEBHOOK_SECRET) throw new AppError(503, 'The payment webhook is not set up', 'WEBHOOK_NOT_SET_UP');
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    throw new AppError(400, 'This message was not signed by Stripe', 'INVALID_SIGNATURE');
  }
  if (event.type !== 'checkout.session.completed') return;

  const session = event.data.object;
  if (session.payment_status !== 'paid' || !session.metadata?.user_id) return;
  const buyer = await User.findById(session.metadata.user_id);
  if (!buyer) {
    console.error(`Paid Stripe session ${session.id} belongs to a removed user, so no credits were added`);
    return;
  }
  await addCredits(session, buyer);
}

export const listPayments = (userEmail: string) => Payment.find({ user_email: userEmail }).sort({ payment_date: -1 });
