import type { RequestHandler } from 'express';
import * as payments from '../services/payment.service';

export const postCheckout: RequestHandler = async (req, res) => {
  res.json({ data: await payments.createCheckout(req.body.packageId, req.user!) });
};

export const postConfirm: RequestHandler = async (req, res) => {
  res.json({ data: await payments.confirmPayment(req.body.sessionId, req.user!) });
};

export const postWebhook: RequestHandler = async (req, res) => {
  await payments.handleStripeEvent(req.body, req.get('Stripe-Signature'));
  res.json({ data: { received: true } });
};

export const getMyPayments: RequestHandler = async (req, res) => {
  res.json({ data: await payments.listPayments(req.user!.user_email) });
};
