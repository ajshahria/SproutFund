import { env } from '../config/env';
import { stripe } from '../config/stripe';
import { PACKAGES } from '../constants/packages';
import { AppError } from '../utils/AppError';
import type { PackageId } from '../validators/payment.validator';

interface Buyer {
  id: string;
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
