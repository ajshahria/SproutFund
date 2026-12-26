import type { RequestHandler } from 'express';
import * as payments from '../services/payment.service';

export const postCheckout: RequestHandler = async (req, res) => {
  res.json({ data: await payments.createCheckout(req.body.packageId, req.user!) });
};
