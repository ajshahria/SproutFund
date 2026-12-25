import { Schema, model } from 'mongoose';

const paymentSchema = new Schema({
  user_email: { type: String, required: true, lowercase: true },
  user_name: { type: String, required: true },
  credits: { type: Number, required: true },
  amount_usd: { type: Number, required: true },
  stripe_session_id: { type: String, required: true, unique: true },
  payment_date: { type: Date, default: Date.now },
});

paymentSchema.index({ user_email: 1, payment_date: -1 });

export const Payment = model('Payment', paymentSchema);
