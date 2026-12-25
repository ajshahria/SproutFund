import { Schema, model } from 'mongoose';

const withdrawalSchema = new Schema({
  creator_email: { type: String, required: true, lowercase: true },
  creator_name: { type: String, required: true },
  withdrawal_credit: { type: Number, required: true, min: 20 },
  withdrawal_amount: { type: Number, required: true }, // dollars = credits / 20
  payment_system: {
    type: String,
    enum: ['Stripe', 'Bkash', 'Rocket', 'Nagad'],
    required: true,
  },
  account_number: { type: String, required: true },
  withdraw_date: { type: Date, default: Date.now },
  status: { type: String, enum: ['pending', 'approved'], default: 'pending' },
});

withdrawalSchema.index({ creator_email: 1, withdraw_date: -1 });
withdrawalSchema.index({ status: 1 });

export const Withdrawal = model('Withdrawal', withdrawalSchema);
